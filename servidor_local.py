from __future__ import annotations

import http.server
import os
import socketserver
from datetime import datetime
from pathlib import Path

HOST = "127.0.0.1"
PORT = 8765
BASE_DIR = Path(__file__).resolve().parent
LOG_DIR = BASE_DIR / "logs"
LOG_FILE = LOG_DIR / "servidor_local.log"


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:
        line = (
            f"[{datetime.now().isoformat(sep=' ', timespec='seconds')}] "
            f"{self.address_string()} - {format % args}"
        )
        print(line)
        with LOG_FILE.open("a", encoding="utf-8") as log:
            log.write(line + "\n")


def main() -> int:
    LOG_DIR.mkdir(exist_ok=True)
    LOG_FILE.write_text(
        f"Servidor iniciado em {datetime.now().isoformat(sep=' ', timespec='seconds')}\n",
        encoding="utf-8",
    )

    try:
        os.chdir(BASE_DIR)
        with socketserver.ThreadingTCPServer((HOST, PORT), Handler) as httpd:
            httpd.allow_reuse_address = True
            print(f"Painel: http://{HOST}:{PORT}/")
            print(f"Teste do QR principal: http://{HOST}:{PORT}/qr.html?slug=principal")
            print("Feche esta janela para encerrar o servidor.")
            httpd.serve_forever()
    except OSError as error:
        message = f"Não foi possível iniciar na porta {PORT}: {error}"
        print(message)
        with LOG_FILE.open("a", encoding="utf-8") as log:
            log.write(message + "\n")
        return 1
    except KeyboardInterrupt:
        print("\nServidor encerrado.")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
