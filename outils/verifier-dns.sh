#!/bin/bash
# Vérifie l'état DNS et HTTPS de obriotconsulting.fr (lecture seule, ne modifie rien).
# À lancer avant la bascule, pendant la propagation, puis après.
#
# Lancement : bash outils/verifier-dns.sh [compte-github]

DOMAINE=obriotconsulting.fr
COMPTE=${1:-}
ok=0; ko=0
verifier() { # libellé, valeur obtenue, valeur attendue (expression régulière)
  if [[ "$2" =~ $3 ]]; then echo "  ✓ $1 : $2"; ok=$((ok+1)); else echo "  ✗ $1 : ${2:-(vide)}  — attendu : $3"; ko=$((ko+1)); fi
}
ligne() { dig +short "$@" | sort | tr '\n' ' ' | sed 's/ $//'; }

echo "Serveurs DNS"
verifier "NS" "$(ligne $DOMAINE NS)" "ovh\.net"

echo "E-mail (ne doit jamais changer)"
verifier "MX" "$(ligne $DOMAINE MX)" "10 mx0\.mail\.ovh\.net\. 20 mx1\.mail\.ovh\.net\. 30 mx2\.mail\.ovh\.net\. 40 mx3\.mail\.ovh\.net\."
verifier "SPF" "$(ligne $DOMAINE TXT)" "v=spf1 include:mx\.ovh\.com ~all"
verifier "Autodiscover" "$(ligne _autodiscover._tcp.$DOMAINE SRV)" "0 0 443 pro2\.mail\.ovh\.net\."

echo "Site (GitHub Pages)"
verifier "A" "$(ligne $DOMAINE A)" "^185\.199\.108\.153 185\.199\.109\.153 185\.199\.110\.153 185\.199\.111\.153$"
verifier "AAAA" "$(ligne $DOMAINE AAAA)" "2606:50c0:8000::153 2606:50c0:8001::153 2606:50c0:8002::153 2606:50c0:8003::153"
verifier "www" "$(ligne www.$DOMAINE CNAME)" "${COMPTE:-[a-z0-9-]+}\.github\.io\.$"

echo "HTTPS"
code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 15 https://www.$DOMAINE/)
verifier "https://www (accueil)" "$code" "^200$"
code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 15 https://www.$DOMAINE/coaching-agile)
verifier "https://www/coaching-agile" "$code" "^200$"
cible=$(curl -s -o /dev/null -w "%{redirect_url}" --max-time 15 https://$DOMAINE/)
verifier "racine → www" "$cible" "^https://www\.$DOMAINE/"

echo
echo "$ok vérification(s) correcte(s), $ko à revoir."
