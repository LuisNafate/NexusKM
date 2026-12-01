import uvicorn

from scripts.bootstrap import bootstrap

# Solo la pasarela de Docker (redes privadas) es proxy de confianza: uvicorn recorre X-Forwarded-For
# desde la derecha y toma la IP que añadió Tailscale, no la que pueda inventar el cliente a la izquierda.
TRUSTED_PROXIES = "127.0.0.1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16"

if __name__ == "__main__":
    bootstrap()
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, forwarded_allow_ips=TRUSTED_PROXIES)
