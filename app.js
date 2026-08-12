// VARIÁVEIS GLOBAIS
let usuarioLogado = JSON.parse(localStorage.getItem('sunhealth_usuario')) || null;
let registros = JSON.parse(localStorage.getItem('sunhealth_registros')) || [];
let meugrafico = null;

// AO CARREGAR A PÁGINA
document.addEventListener("DOMContentLoaded", () => {
    atualizarMenuNav();
    navegarPara('home');
});

// NAVEGAÇÃO ENTRE TELAS (SISTEMA SPA SEM BACKEND)
function navegarPara(idTela) {
    document.querySelectorAll('.tela').forEach(t => t.classList.remove('active'));
    
    const telaDestino = document.getElementById(`tela-${idTela}`);
    if (telaDestino) {
        telaDestino.classList.add('active');
    }

    // Ações executadas ao abrir certas telas
    if (idTela === 'dashboard') carregarDashboard();
    if (idTela === 'historico') carregarHistorico();
    if (idTela === 'registro') {
        document.getElementById('reg-data').value = new Date().toISOString().split('T')[0];
    }
}

// ATUALIZA OS LINKS DO CABEÇALHO
function atualizarMenuNav() {
    const menu = document.getElementById('menu-links');
    if (usuarioLogado) {
        menu.innerHTML = `
            <li><a href="#" onclick="navegarPara('home')">Início</a></li>
            <li><a href="#" onclick="navegarPara('dashboard')">Meu Painel</a></li>
            <li><a href="#" onclick="navegarPara('registro')">+ Novo Registro</a></li>
            <li><a href="#" onclick="navegarPara('historico')">Histórico</a></li>
            <li><a href="#" onclick="navegarPara('informacoes')">Informações</a></li>
            <li><a href="#" onclick="fazerLogout()" class="btn-primary" style="background-color: #64748b;">Sair</a></li>
        `;
    } else {
        menu.innerHTML = `
            <li><a href="#" onclick="navegarPara('home')">Início</a></li>
            <li><a href="#" onclick="navegarPara('informacoes')">Informações</a></li>
            <li><a href="#" onclick="navegarPara('sobre')">Sobre</a></li>
            <li><a href="#" onclick="navegarPara('login')">Login</a></li>
            <li><a href="#" onclick="navegarPara('cadastro')" class="btn-primary">Cadastrar</a></li>
        `;
    }
}

// CADASTRO DE USUÁRIO (LOCALSTORAGE)
function cadastrarUsuario(event) {
    event.preventDefault();
    const nome = document.getElementById('cad-nome').value;
    const email = document.getElementById('cad-email').value;
    const senha = document.getElementById('cad-senha').value;
    const data = document.getElementById('cad-data').value;

    usuarioLogado = { nome, email, senha, data };
    localStorage.setItem('sunhealth_usuario', JSON.stringify(usuarioLogado));

    alert("Conta criada com sucesso!");
    atualizarMenuNav();
    navegarPara('dashboard');
}

// LOGIN
function fazerLogin(event) {
    event.preventDefault();
    const email = document.getElementById('login-email').value;
    const senha = document.getElementById('login-senha').value;

    if (usuarioLogado && usuarioLogado.email === email && usuarioLogado.senha === senha) {
        atualizarMenuNav();
        navegarPara('dashboard');
    } else if (!usuarioLogado) {
        alert("Nenhum usuário cadastrado neste navegador. Crie uma conta!");
    } else {
        alert("E-mail ou senha incorretos.");
    }
}

function fazerLogout() {
    usuarioLogado = null;
    localStorage.removeItem('sunhealth_usuario');
    atualizarMenuNav();
    navegarPara('home');
}

// CÁLCULO DE DIFERENÇA DE HORAS
function calcularTempo() {
    const inicio = document.getElementById('reg-inicio').value;
    const fim = document.getElementById('reg-fim').value;

    if (inicio && fim) {
        const h1 = inicio.split(':');
        const h2 = fim.split(':');
        let d1 = new Date(); d1.setHours(h1[0], h1[1], 0);
        let d2 = new Date(); d2.setHours(h2[0], h2[1], 0);

        let diff = (d2 - d1) / 1000 / 60;
        document.getElementById('reg-tempo').value = diff > 0 ? diff : 0;
    }
}

// SALVAR NOVO REGISTRO DE EXPOSIÇÃO
function salvarExposicao(event) {
    event.preventDefault();
    const data = document.getElementById('reg-data').value;
    const inicio = document.getElementById('reg-inicio').value;
    const fim = document.getElementById('reg-fim').value;
    const tempo = parseInt(document.getElementById('reg-tempo').value) || 0;
    const uv = document.getElementById('reg-uv').value;
    const obs = document.getElementById('reg-obs').value;

    if (tempo <= 0) {
        alert("O horário de término precisa ser maior que o horário de início!");
        return;
    }

    const novoRegistro = { id: Date.now(), data, inicio, fim, tempo, uv, obs };
    registros.push(novoRegistro);
    localStorage.setItem('sunhealth_registros', JSON.stringify(registros));

    document.getElementById('form-registro').reset();
    alert("Exposição registrada com sucesso!");
    navegarPara('dashboard');
}

// CARREGAR DADOS DO DASHBOARD
function carregarDashboard() {
    if (!usuarioLogado) {
        navegarPara('login');
        return;
    }

    document.getElementById('boas-vindas-msg').innerText = `Olá, ${usuarioLogado.nome}! Acompanhe sua exposição solar de forma simples e consciente.`;

    const hojeStr = new Date().toISOString().split('T')[0];
    
    // Filtros e Cálculos
    const minHoje = registros.filter(r => r.data === hojeStr).reduce((acc, r) => acc + r.tempo, 0);
    const minTotal = registros.reduce((acc, r) => acc + r.tempo, 0);

    document.getElementById('dash-hoje').innerText = `${minHoje} min`;
    document.getElementById('dash-total').innerText = `${minTotal} min`;

    // Estimativa de Vitamina D
    const vitBox = document.getElementById('dash-vit-d');
    if (minHoje >= 15 && minHoje <= 30) {
        vitBox.innerText = "Suficiente p/ Hoje";
        vitBox.style.color = "var(--success)";
    } else if (minHoje > 30) {
        vitBox.innerText = "Exposição Elevada";
        vitBox.style.color = "var(--warning)";
    } else {
        vitBox.innerText = "Abaixo do Recomendado";
        vitBox.style.color = "#64748b";
    }

    // Alerta Limite (> 40 min)
    const alertaBox = document.getElementById('alerta-box');
    if (minHoje > 40) {
        alertaBox.classList.remove('hidden');
    } else {
        alertaBox.classList.add('hidden');
    }

    // Renderizar Gráfico (Chart.js)
    renderizarGrafico();
}

// DESENHAR O GRÁFICO
function renderizarGrafico() {
    const ctx = document.getElementById('graficoExposicao').getContext('2d');
    
    // Prepara últimos 5 registros
    const ultimos = registros.slice(-5);
    const labels = ultimos.map(r => r.data);
    const valores = ultimos.map(r => r.tempo);

    if (meugrafico) meugrafico.destroy(); // Reseta se já existir

    meugrafico = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels.length ? labels : ['Sem dados'],
            datasets: [{
                label: 'Minutos de Exposição',
                data: valores.length ? valores : [0],
                backgroundColor: '#0284c7',
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            scales: { y: { beginAtZero: true } }
        }
    });
}

// TABELA HISTÓRICO
function carregarHistorico() {
    const tbody = document.getElementById('tabela-historico-corpo');
    tbody.innerHTML = '';

    if (registros.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Nenhum registro encontrado.</td></tr>';
        return;
    }

    registros.forEach((r) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${r.data}</td>
            <td>${r.inicio}</td>
            <td>${r.fim}</td>
            <td>${r.tempo} min</td>
            <td>${r.uv}</td>
            <td>${r.obs || '-'}</td>
            <td><button class="btn-danger" onclick="excluirRegistro(${r.id})">Excluir</button></td>
        `;
        tbody.appendChild(tr);
    });
}

function excluirRegistro(id) {
    registros = registros.filter(r => r.id !== id);
    localStorage.setItem('sunhealth_registros', JSON.stringify(registros));
    carregarHistorico();
}