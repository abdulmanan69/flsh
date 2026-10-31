#!/bin/sh
# Builds the basic auth file from the env on every boot, so the password lives in
# coolify and never in the repo. With no ADMIN_PASS a one-off password is made and
# printed, which keeps the container usable but never open.
set -eu

USER_NAME="${ADMIN_USER:-admin}"

if [ -z "${ADMIN_PASS:-}" ]; then
  ADMIN_PASS="$(head -c 18 /dev/urandom | base64 | tr -d '=+/')"
  echo "==============================================================="
  echo " ADMIN_PASS was not set. Generated for this boot:"
  echo "   user: $USER_NAME"
  echo "   pass: $ADMIN_PASS"
  echo " set ADMIN_PASS in the environment to keep it between restarts."
  echo "==============================================================="
fi

printf '%s:%s\n' "$USER_NAME" "$(openssl passwd -apr1 "$ADMIN_PASS")" > /etc/nginx/.htpasswd
chmod 644 /etc/nginx/.htpasswd

echo "basic auth ready for user '$USER_NAME'"
