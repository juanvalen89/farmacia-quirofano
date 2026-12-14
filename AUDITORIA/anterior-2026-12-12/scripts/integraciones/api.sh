#!/bin/bash
# Pruebas de /api/write (agente integraciones). Uso: ./api.sh  (server en 4010)
B=http://localhost:4010; rm -f c.txt; curl -s -c c.txt -o /dev/null -d clave=prueba $B/login
W(){ curl -s -b c.txt -H 'Content-Type: application/json' -w " [%{http_code}]\n" -d "$1" $B/api/write; }
echo 1; W '{"ops":[{"k":"a1","op":"set","col":"mov","id":"tfac1","data":{"t":"fac","prov":"","nro":"","total":"mil pesos","fecha":"no-fecha"}},{"k":"a2","op":"set","col":"mov","id":"txyz","data":{"t":"cualquiera","monto":-99999999}}]}'
echo 2; for i in 1 2; do W '{"ops":[{"k":"r1","op":"set","col":"mov","id":"tpago1","data":{"t":"pago","fac":"no-existe","prov":"Proveedor Prueba","monto":5000000,"fecha":"2026-12-12"}}]}'; done
echo 3; W '{"ops":[{"k":"d1","op":"set","col":"mov","id":"tfacA","data":{"t":"fac","prov":"Proveedor Prueba SA","nro":"00003-00001234","total":121000,"fecha":"2026-12-01"}},{"k":"d2","op":"set","col":"mov","id":"tfacB","data":{"t":"fac","prov":"Proveedor Prueba SA","nro":"00003-00001234","total":121000,"fecha":"2026-12-01"}}]}'
echo 4; W '{"ops":[{"k":"u1","op":"update","col":"mov","id":"tfacA","data":{"anul":{"por":"Agustina Piccoli","motivo":"duplicada","ts":"2026-12-12T10:00:00Z"}}}]}'
W '{"ops":[{"k":"s1","op":"set","col":"mov","id":"tfacA","data":{"t":"fac","prov":"Proveedor Prueba SA","nro":"00003-00001234","total":121000,"fecha":"2026-12-01"}}]}'
echo 5; W '{"ops":[{"k":"b1","op":"set","col":"mov","id":"tok1","data":{"t":"egr","monto":100}},{"k":"b3","op":"set","col":"mov","id":"bad id!","data":{"t":"egr"}}]}'
