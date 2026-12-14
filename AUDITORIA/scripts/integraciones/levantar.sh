#!/bin/bash
# Levanta la app de prueba (puerto 4110) apuntando TODO lo externo a los simulados locales.
DB=${1:-a2_int}; shift
EXTRA_ENV="env XUBIO_URL=http://127.0.0.1:41101/API/1.1/ XUBIO_CLIENT_ID=idprueba XUBIO_CLIENT_SECRET=SECRETOXUBIO123 TREELAN_URL=http://127.0.0.1:41102/treelan/ TREELAN_USER=usrprueba TREELAN_PASS=CLAVETREELAN123 SMTP_HOST=localhost SMTP_PORT=41103 SMTP_USER=clinica@prueba.invalid SMTP_PASS=CLAVESMTP123 NODE_EXTRA_CA_CERTS=/tmp/int2/cert.pem ANTHROPIC_API_KEY=sk-CLAVEIA123 ANTHROPIC_BASE_URL=http://127.0.0.1:41104 $*" /tmp/audit2/srv.sh 4110 $DB
