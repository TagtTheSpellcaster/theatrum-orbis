#!/usr/bin/env python3
"""Compone src/ in docs/index.html e docs/sw.js. Con --controlla verifica soltanto che docs/ sia aggiornata."""
import base64
import hashlib
import re
import sys
from pathlib import Path

RADICE = Path(__file__).resolve().parent
SRC, DOCS = RADICE / 'src', RADICE / 'docs'
# ogni modulo usa solo quelli che lo precedono
MODULI = ['testi', 'calcolo', 'terreno', 'futuro', 'disegno', 'dati', 'vista', 'interfaccia']


def leggi(nome):
    return (SRC / nome).read_text(encoding='utf-8')


def unisci(moduli):
    """I moduli diventano un solo script: via import ed export, nomi di primo livello unici."""
    parti, nomi = [], {}
    for m in moduli:
        testo = leggi(m + '.js')
        testo = re.sub(r"^import \{[^}]*\} from '\./\w+\.js';\n", '', testo, flags=re.M)
        testo = re.sub(r'^export (?=(async |const |let |class |function ))', '', testo, flags=re.M)
        if re.search(r'^(import|export)\b', testo, flags=re.M):
            sys.exit(f'{m}.js: forma di import o export non prevista da build.py')
        for nome in re.findall(r'^(?:async )?(?:const|let|class|function\*?) (\w+)', testo, flags=re.M):
            if nome in nomi:
                sys.exit(f'{m}.js: «{nome}» è già definito in {nomi[nome]}.js')
            nomi[nome] = m
        parti.append(testo.strip())
    return '\n\n'.join(parti)


def impronta(testo):
    return "'sha256-" + base64.b64encode(hashlib.sha256(testo.encode()).digest()).decode() + "'"


def componi():
    versione = (RADICE / 'VERSIONE').read_text(encoding='utf-8').strip()
    script = '\n' + unisci(MODULI).replace('{{VERSIONE}}', versione) + '\n'
    stile = '\n' + leggi('stile.css').strip() + '\n'
    if '</script' in script.lower() or '<!--' in script or '</style' in stile.lower():
        sys.exit('I sorgenti contengono un tag che chiuderebbe lo script o lo stile')
    csp = (f"default-src 'none'; script-src {impronta(script)}; style-src {impronta(stile)}; "
           "img-src data: blob:; worker-src 'self'; base-uri 'none'; form-action 'none'")
    pagina = leggi('index.html')
    for chiave, valore in (('CSP', csp), ('STILE', stile), ('SCRIPT', script)):
        pagina = pagina.replace('{{' + chiave + '}}', valore)
    sigla = hashlib.sha256(pagina.encode()).hexdigest()[:8]
    return {'index.html': pagina, 'sw.js': leggi('sw.js').replace('{{CACHE}}', f'{versione}-{sigla}')}


def main():
    file = componi()
    if '--controlla' in sys.argv:
        vecchi = [n for n, t in file.items() if not (DOCS / n).exists() or (DOCS / n).read_text(encoding='utf-8') != t]
        sys.exit(f'docs/ non è aggiornata: {", ".join(vecchi)}. Eseguire build.py' if vecchi else 0)
    DOCS.mkdir(exist_ok=True)
    for nome, testo in file.items():
        (DOCS / nome).write_text(testo, encoding='utf-8', newline='\n')
    print(f'docs/index.html: {len(file["index.html"].encode()) / 1024:.1f} KB')


if __name__ == '__main__':
    main()
