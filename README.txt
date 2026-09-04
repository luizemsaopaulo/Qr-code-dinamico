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


SUPABASE NOVO

O arquivo config.js já está configurado com a URL e a chave publishable
do novo projeto Supabase. A chave publishable é pública e pode ficar no navegador.
Nunca coloque service_role/secret key no site.

EXCLUSÃO PROTEGIDA POR SENHA

A senha de exclusão não fica gravada no JavaScript. A validação ocorre no
Supabase por uma função RPC protegida. O DELETE direto da tabela fica bloqueado.

Se o banco já tinha sido instalado antes desta versão, execute no SQL Editor:

supabase\ATUALIZAR_EXCLUSAO_COM_SENHA.sql

Depois, ainda no SQL Editor, configure a senha uma única vez com o comando
private.set_qr_delete_password(...). Não salve a senha em arquivos públicos.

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
supabase\*.sql      Instalação, atualização da exclusão e remoção do histórico antigo.


ATUALIZAÇÃO DE SESSÃO E QR
---------------------------
- O login do painel agora salva também o refresh token do Supabase e renova a sessão automaticamente.
- Depois de entrar uma vez, o painel deve permanecer conectado neste navegador até você clicar em Sair, limpar os dados do navegador ou a sessão ser revogada no Supabase.
- A senha 238356 continua sendo solicitada somente ao excluir um QR; ela não é salva no navegador.
- A prévia do QR agora usa SVG para ficar mais confiável e nítida; o botão Baixar PNG continua exportando PNG.


DEPURAÇÃO CHROMIUM
------------------
- Não abra index.html diretamente pelo Explorer. Nesse modo o navegador cria endereços file:// e não existe URL pública válida para o QR.
- Para testar no computador, use ABRIR_LOCALMENTE.bat.
- O QR gerado em 127.0.0.1 é apenas para teste local e não deve ser impresso. Para uso real, publique no GitHub Pages e gere/baixe o QR pela página publicada.
