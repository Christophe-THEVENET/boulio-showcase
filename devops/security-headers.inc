# En-têtes de sécurité communs.
#
# nginx n'hérite PAS des add_header du bloc server dès qu'un bloc location en déclare un (ex.
# Cache-Control). Ce fichier est donc inclus dans le bloc server ET dans chaque location qui en ajoute :
# sans cela, les fichiers statiques partaient sans aucune protection.
add_header X-Frame-Options "DENY" always;
add_header X-Content-Type-Options "nosniff" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
add_header Permissions-Policy "geolocation=(), microphone=(), camera=(), payment=(), usb=()" always;
add_header Content-Security-Policy "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; style-src 'self' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https://i.ytimg.com https://yt3.ggpht.com https://yt3.googleusercontent.com; connect-src 'self' https://challenges.cloudflare.com; frame-src https://www.youtube.com https://www.dailymotion.com https://challenges.cloudflare.com; object-src 'none'; base-uri 'self';" always;
