M=/tmp/rnd_proxy_mode
lg() { curl -s -o /dev/null -c /tmp/rnd_ck -X POST -d clave=prueba localhost:4011/login; }
q() { curl -s -m ${2:-15} -o /dev/null -w "%{http_code} %{time_total}s" -b /tmp/rnd_ck "localhost:4011$1"; }
alive() { ps -p $(cat /tmp/server_rendimiento.pid) >/dev/null && echo "server vivo" || echo "SERVER MUERTO"; }
DBURL=postgres://postgres@127.0.0.1:5544/audit_rendimiento_y1 /home/user/audit/work/rendimiento/srv.sh x >/dev/null; lg
echo "normal: healthz $(q /healthz) | docs $(q '/api/docs?since=999999')"
echo refuse > $M; sleep 1
echo "BASE CAÍDA (puerto cerrado): healthz $(q /healthz) | docs $(q '/api/docs?since=999999') | blob $(q /_blob/0123456789abcdef0123456789abcdef)"; alive; tail -2 /tmp/server_rendimiento.log | cut -c1-150
echo ok > $M; sleep 1
echo "base vuelve: docs $(q '/api/docs?since=999999')"; alive
# conexiones ociosas cortadas (reinicio/failover de la base)
for i in 1 2 3 4 5 6; do q '/api/docs?since=999999' >/dev/null & done; wait
echo cut > $M; sleep 2; alive; grep -c "Error\|error" /tmp/server_rendimiento.log; tail -4 /tmp/server_rendimiento.log | cut -c1-200
