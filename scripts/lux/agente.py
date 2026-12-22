"""
Crea o actualiza el agente Lux en ElevenLabs.

    python scripts/lux/agente.py            # crea el agente (la primera vez)
    python scripts/lux/agente.py --voz ID   # cambia la voz

Lee la clave de ELEVENLABS_API_KEY (nunca la escribas en este archivo). El id
del agente queda en src/data/lux.js: si ya hay uno, se actualiza ese agente en
vez de crear otro. El texto de Lux esta en prompt.md, junto a este archivo.

Las herramientas de cliente (`ir_a_seccion`, `abrir_proyecto`, `cotizar`,
`cambiar_idioma`) son las de src/components/lux/herramientas.js: si cambias una,
cambia las dos.
"""

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
ARCHIVO_ID = RAIZ / "src" / "data" / "lux.js"
API = "https://api.elevenlabs.io/v1/convai/agents"

VOZ_POR_DEFECTO = "sDSHR4NP2A6Ol4x03K76"  # Alejandro: locutor colombiano, energico
LLM = "claude-haiku-4-5"
PROYECTOS = ["liuto", "luz-de-hecate", "spa", "preescolar", "kiralooro", "ana-frank"]
IDIOMAS = ["es", "en", "fr", "de", "pt", "it", "zh", "ja"]
# Desde donde se puede hablar con Lux (el agente es publico).
DOMINIOS = ["contraluz-sandy.vercel.app", "localhost", "127.0.0.1"]


def herramienta(nombre, descripcion, propiedades, requeridas):
    return {
        "type": "client",
        "name": nombre,
        "description": descripcion,
        "expects_response": True,
        "response_timeout_secs": 10,
        "parameters": {"type": "object", "properties": propiedades, "required": requeridas},
    }


HERRAMIENTAS = [
    herramienta(
        "ir_a_seccion",
        "Lleva la pagina a una seccion: inicio (el mapa del mundo), servicios, proyectos (la galeria con todos los proyectos), estudio (nosotros) o contacto (Cotizar).",
        {"seccion": {"type": "string", "enum": ["inicio", "servicios", "proyectos", "estudio", "contacto"], "description": "Seccion de destino"}},
        ["seccion"],
    ),
    herramienta(
        "abrir_proyecto",
        "Abre la pagina de un proyecto del estudio.",
        {"proyecto": {"type": "string", "enum": PROYECTOS, "description": "Id del proyecto"}},
        ["proyecto"],
    ),
    herramienta(
        "cotizar",
        "Abre Cotizar con el servicio, el tipo y los metros ya elegidos; la persona confirma y envia el formulario.",
        {
            "servicio": {"type": "string", "enum": ["diseno", "render", "supervision", "social"], "description": "diseno = diseno arquitectonico, render = visualizacion arquitectonica, supervision = supervision de obra, social = aporte social"},
            "tipo": {"type": "string", "enum": ["interior", "residencial", "comercial", "exterior"], "description": "Tipo de proyecto, si lo dijo (exterior solo para render)"},
            "metros": {"type": "number", "description": "Area aproximada en metros cuadrados, si la dijo (solo diseno)"},
        },
        ["servicio"],
    ),
    herramienta(
        "cambiar_idioma",
        "Cambia el idioma de la pagina.",
        {"idioma": {"type": "string", "enum": IDIOMAS, "description": "Codigo del idioma"}},
        ["idioma"],
    ),
]


def configuracion(voz):
    prompt = (Path(__file__).parent / "prompt.md").read_text(encoding="utf-8")
    return {
        "name": "Lux — CONTRA/LUZ",
        "conversation_config": {
            "agent": {
                "first_message": "Hola, soy Lux. ¿Te muestro los proyectos o te ayudo a cotizar?",
                "language": "es",
                "prompt": {
                    "prompt": prompt,
                    "llm": LLM,
                    "temperature": 0.4,
                    "tools": HERRAMIENTAS,
                    "built_in_tools": {"end_call": {}, "language_detection": {}},
                },
            },
            "tts": {"voice_id": voz},
            "asr": {"keywords": ["Lux", "Contraluz", "Kiralooro", "Liuto", "Hecate", "render"]},
            # Solo texto: la web no usa voz en vivo (el saludo es un audio grabado),
            # asi no gasta minutos de voz aunque alguien use el id del agente.
            "conversation": {"text_only": True, "max_duration_seconds": 600},
        },
        "platform_settings": {
            "auth": {"enable_auth": False, "allowlist": [{"hostname": d} for d in DOMINIOS]},
            "call_limits": {"agent_concurrency_limit": 5, "daily_limit": 150, "bursting_enabled": False},
            # Lo que la web puede ajustar al empezar: idioma y saludo.
            "overrides": {
                "conversation_config_override": {
                    "agent": {"first_message": True, "language": True},
                }
            },
            "guardrails": {"version": "1", "focus": {"is_enabled": True}, "prompt_injection": {"is_enabled": True}},
        },
    }


def pedir(metodo, url, cuerpo=None):
    clave = os.environ.get("ELEVENLABS_API_KEY")
    if not clave:
        sys.exit("Falta ELEVENLABS_API_KEY en el entorno.")
    req = urllib.request.Request(
        url,
        method=metodo,
        data=json.dumps(cuerpo).encode("utf-8") if cuerpo is not None else None,
        headers={"xi-api-key": clave, "Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req) as r:
            return json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        sys.exit(f"ElevenLabs respondio {e.code}: {e.read().decode('utf-8', 'replace')[:800]}")


def id_guardado():
    if not ARCHIVO_ID.exists():
        return None
    m = re.search(r"LUX_AGENT_ID = '([^']*)'", ARCHIVO_ID.read_text(encoding="utf-8"))
    return m.group(1) if m and m.group(1) else None


def guardar_id(agent_id):
    ARCHIVO_ID.write_text(
        "/**\n"
        " * Agente de ElevenLabs de Lux (lo crea scripts/lux/agente.py).\n"
        " * El id es publico: el agente solo acepta conexiones desde los dominios de\n"
        " * la web y tiene un tope diario de conversaciones.\n"
        " */\n"
        f"export const LUX_AGENT_ID = '{agent_id}';\n",
        encoding="utf-8",
    )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--voz", default=None, help="voice_id de ElevenLabs")
    args = ap.parse_args()
    agent_id = id_guardado()
    if agent_id:
        actual = pedir("GET", f"{API}/{agent_id}")
        voz = args.voz or actual["conversation_config"]["tts"]["voice_id"]
        pedir("PATCH", f"{API}/{agent_id}", configuracion(voz))
        print(f"Agente actualizado: {agent_id} (voz {voz})")
    else:
        r = pedir("POST", f"{API}/create", configuracion(args.voz or VOZ_POR_DEFECTO))
        agent_id = r["agent_id"]
        guardar_id(agent_id)
        print(f"Agente creado: {agent_id}")
    print(f"Probar: https://elevenlabs.io/app/talk-to?agent_id={agent_id}")
    print(f"Editar: https://elevenlabs.io/app/agents/agents/{agent_id}")


if __name__ == "__main__":
    main()
