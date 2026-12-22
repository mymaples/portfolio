# Opens Win11Debloat, a free tool by Raphire (MIT licence).
# CHANGES THE SYSTEM once you select "Apply Changes" in its window.
# Downloads the newest version from GitHub and asks for administrator rights.
# Source: https://github.com/Raphire/Win11Debloat

& ([scriptblock]::Create((irm "https://debloat.raphi.re/")))
