#!/bin/bash
set -e
dir="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null && pwd )"
pushd "$dir" > /dev/null

case "$1" in
start)
    podman compose -p heisse-preise \
        -f docker-compose.base.yml -f docker-compose.prod.yml up -d --build
    ;;
startdev)
    podman compose -p heisse-preise \
        -f docker-compose.base.yml -f docker-compose.dev.yml up --build
    ;;
stop)
    podman compose -p heisse-preise -f docker-compose.base.yml down -t 1
    ;;
shell)
    podman exec -it hp_site bash
    ;;
logs)
    podman compose -p heisse-preise -f docker-compose.base.yml logs -f
    ;;
*)
    echo "Usage: podman-control.sh {start|startdev|stop|shell|logs}"
    ;;
esac

popd > /dev/null
