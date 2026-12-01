---
id: guia-instalacao-clone-web-api
title: Guia de instalação e execução local do ZELLA WEB e API
section: devops
order: 20
summary: Pré-requisitos para clonar o ZELLA no Windows, preparar WEB e API e iniciar os projetos localmente.
tags:
  - instalacao
  - setup-local
  - web
  - api
status: partial
audience: internal
sources:
  - path: ../ZELLA/WEB/README.md
    note: Setup WEB, comando de execução e versão Node usada pelo CI
  - path: ../ZELLA/WEB/package.json
    note: Scripts start e debug e dependências do Angular
  - path: ../ZELLA/API/README.md
    note: Pré-requisitos .NET, restore e inicialização local da API
  - path: ../ZELLA/API/global.json
    note: SDK .NET fixado para o repositório
  - path: ../ZELLA/API/SmartZ.API/SmartZ.API.csproj
    note: Target framework .NET da API
  - path: ../ZELLA/API/SmartZ.API/Properties/launchSettings.json
    note: Perfil local e porta de desenvolvimento da API
  - path: ../ZELLA/API/docker-compose-smartz-sql.yml
    note: Definição disponível para SQL Server local via Docker
related:
  - arquitetura-configuracoes-ambientes
  - devops-cicd-infraestrutura
  - mapa-servidores-e-ambientes
  - catalogo-clientes-e-produtos
---

## 1. Pré-requisitos

Este roteiro considera Windows e o repositório `https://github.com/Zella-Sistemas/ZELLA`. Para clonar, sua conta precisa ter acesso ao repositório.

| Ferramenta | Para que serve | Requisito deste checkout |
|---|---|---|
| Git for Windows | Clonar e atualizar o código | Instale pelo [site oficial do Git](https://git-scm.com/install/windows). |
| Node.js e npm | Instalar dependências e executar o WEB | Use Node.js 22 LTS, com versão 22.12 ou superior. O npm é instalado junto com Node.js. O WEB usa Angular 21, compatível com Node 20.19+, 22.12+ ou 24+. |
| .NET SDK | Restaurar e executar a API | Instale o SDK .NET 10. O `API/global.json` solicita 10.0.100 e permite versões posteriores da linha de recursos do SDK 10. |
| Docker Desktop | Executar dependências em containers, como SQL Server e Testcontainers | Instale o [Docker Desktop para Windows](https://docs.docker.com/desktop/setup/install/windows-install/) com backend WSL 2. Habilite virtualização no BIOS/UEFI e instale/atualize o WSL 2 conforme a documentação Docker. |
| SQL Server Management Studio 22 (SSMS) | Conectar e administrar uma instância SQL Server | Opcional para executar WEB/API; útil para inspecionar o banco. Baixe pelo [guia oficial de instalação do SSMS 22](https://learn.microsoft.com/en-us/ssms/install/install). |

O SSMS é uma ferramenta cliente e não instala o mecanismo do SQL Server. O banco local em container é uma opção separada; o compose do repositório define uma imagem SQL Server 2022. O Docker Desktop atende às dependências containerizadas, mas não substitui as configurações de acesso e conexão exigidas pela API.

O WEB está configurado em Angular 21 e seu README registra Node 20 no fluxo de CI. A tabela de compatibilidade do Angular 21 também aceita Node 22.12 ou superior; por isso este guia usa Node 22 LTS. Confira os requisitos atuais de [compatibilidade do Angular](https://angular.dev/reference/versions).

Visual Studio completo não é necessário para executar a API pela linha de comando. SSMS 22 usa o Visual Studio Installer para instalar o próprio SSMS; isso não exige instalar a IDE Visual Studio.

## 2. Instalar as ferramentas

1. Instale Git for Windows e confirme no PowerShell:

   ```powershell
   git --version
   ```

2. Instale Node.js 22 LTS pelo [site oficial](https://nodejs.org/en/download/). Feche e reabra o terminal e confirme:

   ```powershell
   node --version
   npm --version
   ```

3. Instale o [.NET SDK 10 para Windows](https://dotnet.microsoft.com/download/dotnet/10.0) e confirme:

   ```powershell
   dotnet --list-sdks
   ```

4. Instale e inicie o Docker Desktop. Para o backend WSL 2, confira a [instalação do WSL 2](https://learn.microsoft.com/windows/wsl/install) e depois valide:

   ```powershell
   wsl --version
   docker version
   docker compose version
   ```

5. Se precisar administrar o SQL Server pelo SSMS, baixe e execute `vs_SSMS.exe`. O instalador abre o Visual Studio Installer; selecione os componentes do SQL Server Management Studio e conclua a instalação.

## 3. Clonar o repositório

Abra o PowerShell na pasta em que deseja guardar o código e execute:

```powershell
git clone https://github.com/Zella-Sistemas/ZELLA.git
Set-Location ZELLA
```

Se o repositório solicitar autenticação, use o método aprovado pela organização. Não grave tokens ou credenciais na URL do clone.

## 4. Preparar e iniciar o WEB

Em um terminal PowerShell, a partir da raiz do clone:

```powershell
Set-Location WEB
npm install --force
npm run debug
```

O script `debug` inicia o Angular na porta 4200. Acesse `http://localhost:4200`. O alvo da API e as demais opções do ambiente debug vêm dos arquivos em `WEB/src/environments/`; confirme que a configuração local aponta para a API disponível e não adicione segredos ao repositório.

O README do WEB descreve `npm ci --legacy-peer-deps` como instalação usada no CI. Este procedimento usa `npm install --force` para atender ao fluxo solicitado para setup local. Se o npm alterar `package-lock.json`, descarte essa alteração local antes de atualizar ou enviar mudanças que não façam parte do seu trabalho.

## 5. Preparar e iniciar a API

Abra um segundo terminal PowerShell. A API usa .NET 10 e não depende de Node.js para iniciar. Execute:

```powershell
Set-Location API
dotnet --version
dotnet restore SmartZ.sln
dotnet run --project SmartZ.API/SmartZ.API.csproj
```

O perfil de desenvolvimento declara `http://localhost:5009`. A API depende das configurações locais de banco, autenticação e serviços integrados. Configure esses valores pelos mecanismos locais aprovados pela equipe; não copie segredos de `appsettings*.json` para arquivos versionados ou documentação. O comando `dotnet run` não executa migrations automaticamente.

## 6. Banco local com Docker e SSMS

O repositório inclui `API/docker-compose-smartz-sql.yml`, com SQL Server 2022. Se o ambiente local da equipe usar esse compose, inicie o Docker Desktop e, dentro de `API`, execute:

```powershell
docker compose -f docker-compose-smartz-sql.yml up -d
docker compose -f docker-compose-smartz-sql.yml ps
```

Use as credenciais e parâmetros definidos pelo procedimento local aprovado; não reutilize valores de produção. A API ainda precisa receber sua connection string e demais opções locais por configuração segura. O compose de banco não configura sozinho a API nem cria os dados funcionais necessários.

No SSMS, conecte-se usando o servidor e a autenticação definidos para o container/ambiente local. A porta e credenciais devem ser obtidas da configuração local vigente, sem assumir valores de outro ambiente.

## 7. Executar os dois projetos

Mantenha os dois terminais abertos:

| Terminal | Diretório | Comando | Endereço local |
|---|---|---|---|
| API | `ZELLA/API` | `dotnet run --project SmartZ.API/SmartZ.API.csproj` | `http://localhost:5009` |
| WEB | `ZELLA/WEB` | `npm run debug` | `http://localhost:4200` |

Inicie primeiro a API e os serviços locais necessários; depois inicie o WEB. Se o frontend abrir, mas não carregar dados, confirme a URL configurada no ambiente Angular debug, o estado da API, a connection string local, autenticação e disponibilidade das integrações necessárias.

## Documentos relacionados

- [Mapa de servidores e ambientes](./mapa-servidores-e-ambientes.md)
- [Catálogo de clientes, tecnologias e repositórios](./catalogo-clientes-e-produtos.md)

## Referências oficiais de instalação

- [Node.js para Windows](https://nodejs.org/en/download/)
- [Git for Windows](https://git-scm.com/install/windows)
- [Instalação do .NET no Windows](https://learn.microsoft.com/dotnet/core/install/windows)
- [Docker Desktop no Windows](https://docs.docker.com/desktop/setup/install/windows-install/)
- [Instalação do WSL](https://learn.microsoft.com/windows/wsl/install)
- [Instalação do SSMS 22](https://learn.microsoft.com/en-us/ssms/install/install)
