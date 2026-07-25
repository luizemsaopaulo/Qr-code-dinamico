QR DINÂMICO — PAINEL NA PÁGINA PRINCIPAL

A página principal do GitHub Pages agora abre o painel:

https://SEU-USUARIO.github.io/qr-dinamico-whatsapp/

Os QR Codes apontam para:

https://SEU-USUARIO.github.io/qr-dinamico-whatsapp/qr.html?slug=principal

Você pode criar vários identificadores, por exemplo:

qr.html?slug=facebook
qr.html?slug=cardapio
qr.html?slug=instagram
qr.html?slug=pagamento

Quem escaneia o QR vai diretamente ao destino configurado e não vê o
painel administrativo.

Depois de imprimir, você pode trocar o destino sem gerar outro QR. Não
altere o slug nem o nome do repositório.

COMPATIBILIDADE

QRs antigos que usem index.html?slug=... são encaminhados por route.js
para qr.html?slug=..., evitando que parem de funcionar.

SEM HISTÓRICO

Esta versão não registra leituras, horários, navegadores, dispositivos
ou origens. O Supabase guarda somente os QR Codes e destinos.

Caso a tabela antiga ainda exista, execute uma única vez no SQL Editor:

supabase\REMOVER_HISTORICO_ACESSOS.sql

PUBLICAR

Execute:

PUBLICAR_NO_GITHUB_E_ATIVAR_PAGES.bat

O mesmo repositório será atualizado. O painel ficará na página principal.

TESTAR LOCALMENTE

Execute:

ABRIR_LOCALMENTE.bat

Painel:
http://127.0.0.1:8765/

QR principal:
http://127.0.0.1:8765/qr.html?slug=principal

ARQUIVOS

index.html          Painel principal.
admin.html          Encaminha o endereço antigo para o painel.
qr.html             Página pública dos QR Codes.
route.js            Compatibilidade com QRs antigos.
admin.js            Criação e edição dos QRs.
redirect.js         Redirecionamento para o destino.
utils.js            Funções compartilhadas.
config.js           Configuração pública do Supabase.
base.css
admin.css
redirect.css        Estilos separados e soltos na raiz.
qrcode.min.js       Geração do PNG.
supabase\*.sql      Instalação e remoção do histórico antigo.
