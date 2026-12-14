# STAR Wise — Temporadas 35 e 36

Site estático com sincronização automática da planilha original. Sem dependências npm, senhas ou credenciais.

## Como funciona

O GitHub Actions consulta as duas temporadas a cada hora, no minuto 17 (UTC). Também executa ao enviar código para main e pelo botão Run workflow. O agendamento pode sofrer atrasos do GitHub; não é atualização em tempo real.

- T35: Resumo, Jogadores T35, Batalhas e Destruições T35.
- T36: Coleta T36, Jogadores T36, Batalhas T36 e Base Destruições T36.

As abas de apresentação da T36 ainda contêm referências à T35. Por isso, os totais da T36 vêm de Coleta T36; mapas e medalhas são calculados a partir das bases individuais e de batalhas da T36. Não há alteração na planilha.

A página inicial abre a temporada atual (T36), também acessível por temporada36.html. A T35 fica arquivada em temporada35.html; arquivo.html reúne as temporadas encerradas. A barra fixa destaca a atual e preserva a seção aberta ao trocar de temporada. Os atalhos incluem mapas, tripulação, medalhas, armamentos e batalhas.

O sincronizador lê duas vezes para detectar mudanças durante a coleta e valida as duas temporadas antes de salvar dist/data.json (T35) e dist/data36.json (T36). Todos os indicadores, destaques, equipes, mapas, jogadores, armamentos e datas são renderizados a partir do arquivo da temporada selecionada. Se a coleta falhar, o workflow para antes da publicação e o site anterior continua no ar. O navegador mostra quando ocorreu a última sincronização bem-sucedida e sinaliza atraso superior a três horas.

A fonte continua sendo a planilha: este código não consulta diretamente a API do jogo nem atualiza a planilha. Os dados do jogo só mudam no site depois que a planilha for atualizada.

## Publicação

1. Criar um repositório e enviar o conteúdo desta pasta para a branch main.
2. Em Settings → Pages → Build and deployment, selecionar GitHub Actions.
3. Na aba Actions, executar “Sincronizar planilha e publicar site” e aguardar sucesso.

O Pages publica somente dist/. Não envia scripts, CSVs de origem ou configurações do Sites ao site.

A planilha precisa continuar acessível para leitura sem login. Se esse acesso for revogado, o workflow falhará e preservará a publicação anterior. Nenhuma permissão do Google Drive é alterada pelo código.

Em repositórios públicos, o GitHub pode desativar agendamentos após 60 dias sem atividade; nesse caso reative o workflow na aba Actions.

## Uso local

Requer Node.js 22 ou superior.

```sh
npm test
npm run sync
```

Sirva dist/ por um servidor HTTP para visualizar. Não abra index.html diretamente por file://, pois o navegador precisa ler data.json.

As validações rejeitam alterações incompatíveis da estrutura, números inválidos, duplicações, divergências de totais e dados de outra temporada. A T36 valida a conta de cada jogador e calcula “Sem classificação” pelo total menos os cinco armamentos informados na API; o layout de doze colunas com saldo explícito também é aceito. Novas temporadas exigem adaptação explícita.

Documentação: [agendamentos do GitHub](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) · [GitHub Pages com Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
