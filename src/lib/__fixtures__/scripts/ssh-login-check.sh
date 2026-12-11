#!/usr/bin/env bash
# ssh-login-check.sh - read-only. Run it on the computer that CAN'T log in.
# Checks, in order: name lookup, the SSH port, local key permissions, and what
# the server says during one non-interactive login attempt. Changes nothing.
# Works on Linux and macOS, and follows ~/.ssh/config like ssh itself does.
# Usage: bash ssh-login-check.sh user@server.example.com [port]
set -u

target="${1:?usage: bash $0 user@host [port]}"
port_arg="${2:-}"

# Pass -p only when a port was given, so a Port line in ~/.ssh/config still counts.
ssh_cmd() {
  if [ -n "$port_arg" ]; then ssh -p "$port_arg" "$@"; else ssh "$@"; fi
}

# Ask ssh which host name and port it will really use.
settings=$(ssh_cmd -G "$target" 2>/dev/null)
host=$(printf '%s\n' "$settings" | awk '$1 == "hostname" { print $2; exit }')
port=$(printf '%s\n' "$settings" | awk '$1 == "port" { print $2; exit }')
host="${host:-${target#*@}}"
port="${port:-${port_arg:-22}}"
echo "Checking $host, port $port (what ssh uses for $target)"

# An IP address needs no lookup: only digits and dots, or any colon (IPv6).
is_ip() {
  case "$1" in *:*) return 0 ;; *[!0-9.]*) return 1 ;; *) return 0 ;; esac
}

# Linux has getent; macOS has dscacheutil.
resolves() {
  if command -v getent >/dev/null 2>&1; then getent hosts "$1" >/dev/null
  else dscacheutil -q host -a name "$1" 2>/dev/null | grep -q address
  fi
}

# Try a TCP connection and give up after 5 seconds. Needs no extra tools.
port_open() {
  bash -c 'exec 3<>"/dev/tcp/$1/$2"' _ "$1" "$2" 2>/dev/null &
  local pid=$!
  ( sleep 5; kill "$pid" ) >/dev/null 2>&1 &
  local watcher=$!
  wait "$pid"
  local rc=$?
  kill "$watcher" 2>/dev/null
  return "$rc"
}

# File mode as a number such as 600: GNU stat first, then macOS stat.
mode_of() {
  stat -c '%a' "$1" 2>/dev/null || stat -f '%Lp' "$1"
}

echo "== 1. Name lookup =="
if is_ip "$host"; then
  echo "OK:   $host is an IP address, so there is no name to look up"
elif resolves "$host"; then
  echo "OK:   $host resolves"
else
  echo "FAIL: $host does not resolve. Check the name or your DNS."
fi

echo "== 2. Port $port =="
if port_open "$host" "$port"; then
  echo "OK:   port $port is open"
else
  echo "FAIL: can't reach port $port. Check the firewall, VPN or port number."
fi

echo "== 3. Local key files =="
ssh_dir="$HOME/.ssh"
if [ -d "$ssh_dir" ]; then
  perms=$(mode_of "$ssh_dir")
  if [ "$perms" = "700" ]; then echo "OK:   ~/.ssh is 700"
  else echo "WARN: ~/.ssh is $perms (should be 700)"; fi
  for key in "$ssh_dir"/id_*; do
    [ -e "$key" ] || continue
    case "$key" in *.pub) continue ;; esac
    kp=$(mode_of "$key")
    # ssh refuses a private key that other users can read; 600 and 400 are both fine.
    case "$kp" in
      *00) echo "OK:   $(basename "$key") is $kp" ;;
      *)   echo "WARN: $(basename "$key") is $kp (should be 600 or 400)" ;;
    esac
  done
else
  echo "WARN: no ~/.ssh folder, so this computer has no keys yet"
fi

echo "== 4. What the server says =="
ssh_cmd -v -o BatchMode=yes -o ConnectTimeout=5 "$target" true 2>&1 \
  | grep -E 'Authentications that can continue|Offering public key|Permission denied|Connection refused|Host key verification failed' \
  | sed 's/^debug1: //' | awk '!seen[$0]++'

echo
echo "If you see only 'publickey' and then 'Permission denied', the server"
echo "doesn't have this computer's public key yet."
