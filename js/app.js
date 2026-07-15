/* ==========================================================================
   CONFIGURAÇÕES DE INTEGRAÇÃO (SUPABASE & EMAILJS)
   ========================================================================== */

// Configurações do seu projeto Supabase
const SUPABASE_URL = "https://ppfctynjpolpesdjpwvu.supabase.co"; 
const SUPABASE_ANON_KEY = "sb_publishable_9mNuBD7bhS_6JLFF23_WEg_OwKtJEBU"; // Sua chave inserida com sucesso!

let supabaseClient = null;

// Inicialização segura do Supabase para evitar erros de carregamento
if (typeof supabase !== 'undefined') {
    try {
        supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    } catch (err) {
        console.error("Erro ao configurar cliente Supabase:", err);
    }
} else {
    console.warn("Aviso: SDK do Supabase não carregado. Verifique a ordem dos scripts no HTML.");
}

// Inicializa o EmailJS
(function() {
    if (typeof emailjs !== 'undefined') {
        emailjs.init("uMVjsy3oJL_dbDbHu");
    } else {
        console.warn("Aviso: SDK do EmailJS não foi detectado.");
    }
})();

/* ==========================================================================
   LÓGICA CORPORATIVA DO MAPA DE APRENDIZAGEM VAK - VERSÃO INTEGRADA
   ========================================================================== */

let perguntaAtual = 0;
let pontuacao = { V: 0, A: 0, K: 0 };
let respostasUsuario = [];
let leadTemporario = { nome: "", email: "" };
let estrelasSelecionadas = 0;

// Elementos de Vinculação Estrutural
const linksIniciar = document.querySelectorAll('a[href="#quiz"]');
const quizSection = document.getElementById('quiz');
const quizContainer = document.getElementById('quiz-container');
const resultadoSection = document.getElementById('resultado');
const resultadoFinalDiv = document.getElementById('resultadoFinal');
const historicoContainer = document.getElementById('historico-container');

// Inicialização de Gatilhos e Carregamento Inicial
document.addEventListener('DOMContentLoaded', () => {
    carregarHistorico();
    criarModalAvaliacaoHTML(); // Garante que a estrutura do Modal exista no HTML
});

// Controle de rolagem inteligente descontando a Navbar Fixa
linksIniciar.forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        if (quizSection) {
            quizSection.classList.remove('d-none');
            const topoQuiz = quizSection.getBoundingClientRect().top + window.pageYOffset - 100;
            window.scrollTo({
                top: topoQuiz,
                behavior: 'smooth'
            });
        }
        iniciarQuiz();
    });
});

function iniciarQuiz() {
    perguntaAtual = 0;
    pontuacao = { V: 0, A: 0, K: 0 };
    respostasUsuario = [];
    leadTemporario = { nome: "", email: "" };
    
    if (quizSection) quizSection.classList.remove('d-none');
    if (resultadoSection) resultadoSection.classList.add('d-none');
    
    exibirFormularioCapturaInicial();

    if (quizSection) {
        const topoQuiz = quizSection.getBoundingClientRect().top + window.pageYOffset - 110;
        window.scrollTo({
            top: topoQuiz,
            behavior: 'smooth'
        });
    }
}

function exibirFormularioCapturaInicial() {
    if (!quizContainer) return;

    quizContainer.innerHTML = `
        <div class="card quiz-card p-4 p-md-5 animate-fade-in text-center" style="max-width: 600px; margin: 0 auto;">
            <i class="bi bi-person-vcard text-warning fs-1 mb-3"></i>
            <h3 class="fw-bold text-dark">Identifique-se para iniciar</h3>
            <p class="text-muted mb-4">Preencha os campos abaixo de forma rápida para liberar o seu teste de perfil de aprendizagem.</p>
            
            <form id="formCaptura" onsubmit="salvarLeadEIniciar(event)">
                <div class="mb-3 text-start">
                    <label class="form-label fw-bold small text-dark">Nome (ou apelido)</label>
                    <input type="text" id="leadNome" class="form-control py-2" placeholder="Digite seu nome" required style="border-radius: 8px;">
                </div>
                <div class="mb-4 text-start">
                    <label class="form-label fw-bold small text-dark">E-mail Principal</label>
                    <input type="email" id="leadEmail" class="form-control py-2" placeholder="exemplo@email.com" required style="border-radius: 8px;">
                </div>
                <button type="submit" class="btn btn-warning w-100 py-3 fw-bold text-dark rounded-pill shadow-sm">
                    Começar o Teste <i class="bi bi-play-fill"></i>
                </button>
            </form>
        </div>
    `;
}

window.salvarLeadEIniciar = function(e) {
    e.preventDefault();
    leadTemporario.nome = document.getElementById('leadNome').value;
    leadTemporario.email = document.getElementById('leadEmail').value;
    
    renderizarPergunta();
};

function renderizarPergunta() {
    if (!quizContainer) return;

    if (typeof perguntasVAK === 'undefined') {
        quizContainer.innerHTML = `
            <div class="alert alert-danger text-center m-4">
                <strong>Erro Técnico:</strong> O banco de dados de questões (js/perguntas.js ou variável) não foi carregado corretamente no HTML.
            </div>
        `;
        return;
    }

    if (perguntaAtual >= perguntasVAK.length) {
        processarResultadoFinal();
        return;
    }

    const pergunta = perguntasVAK[perguntaAtual];
    const totalPerguntas = perguntasVAK.length;
    const progresso = (perguntaAtual / totalPerguntas) * 100;

    quizContainer.innerHTML = `
        <div class="card quiz-card p-4 p-md-5 animate-fade-in">
            <div class="d-flex justify-content-between align-items-center mb-2">
                <span class="text-muted small fw-medium">Questão ${perguntaAtual + 1} de ${totalPerguntas}</span>
                <span class="text-muted small fw-bold">${Math.round(progresso)}%</span>
            </div>
            <div class="progress mb-4" style="height: 6px;">
                <div class="progress-bar bg-warning" role="progressbar" style="width: ${progresso}%"></div>
            </div>

            <h4 class="fw-bold mb-4" style="color: #1e293b;">${pergunta.enunciado}</h4>

            <div class="d-flex flex-column gap-3 mt-1">
                ${pergunta.alternativas.map((alt, index) => `
                    <button type="button" class="option-btn py-3" onclick="selecionarResposta('${alt.perfil}')">
                        <span class="option-badge">${String.fromCharCode(65 + index)}</span>
                        <div class="option-text" style="font-size: 1rem;">${alt.texto}</div>
                    </button>
                `).join('')}
            </div>
            
            ${perguntaAtual > 0 ? `
                <div class="mt-4">
                    <button class="btn btn-sm text-muted p-0 border-0 bg-transparent" onclick="voltarPergunta()">
                        <i class="bi bi-arrow-left"></i> Voltar para a anterior
                    </button>
                </div>
            ` : ''}
        </div>
    `;
}

window.selecionarResposta = function(perfil) {
    respostasUsuario[perguntaAtual] = perfil;
    perguntaAtual++;
    renderizarPergunta();
};

window.voltarPergunta = function() {
    if (perguntaAtual > 0) {
        perguntaAtual--;
        renderizarPergunta();
    }
};

async function processarResultadoFinal() {
    pontuacao = { V: 0, A: 0, K: 0 };
    respostasUsuario.forEach(perfil => {
        if (pontuacao[perfil] !== undefined) pontuacao[perfil]++;
    });
    
    const totalRespostas = respostasUsuario.length || 1;
    const pctV = Math.round((pontuacao.V / totalRespostas) * 100);
    const pctA = Math.round((pontuacao.A / totalRespostas) * 100);
    const pctK = Math.round((pontuacao.K / totalRespostas) * 100);

    let maiorPontuacao = Math.max(pontuacao.V, pontuacao.A, pontuacao.K);
    let perfilDominante = "Visual";
    if (maiorPontuacao === pontuacao.A) perfilDominante = "Auditivo";
    if (maiorPontuacao === pontuacao.K) perfilDominante = "Cinestésico";

    quizContainer.innerHTML = `
        <div class="text-center py-5">
            <div class="spinner-border text-warning mb-3" role="status"></div>
            <p class="text-muted">Gravando e preparando seus resultados...</p>
        </div>
    `;

    if (supabaseClient) {
        try {
            await supabaseClient.from('leads_quiz').insert([{
                nome: leadTemporario.nome,
                email: leadTemporario.email,
                resultado_visual: pctV,
                resultado_auditivo: pctA,
                resultado_cinestesico: pctK,
                perfil_dominante: perfilDominante
            }]);
        } catch (error) {
            console.error("Falha ao salvar no Supabase:", error);
        }
    }

    enviarEmailRelatorio(leadTemporario.nome, leadTemporario.email, perfilDominante, pctV, pctA, pctK);

    exibirLoading();
}

function exibirLoading() {
    if (quizSection) quizSection.classList.add('d-none');
    if (resultadoSection) resultadoSection.classList.remove('d-none');
    
    if (resultadoFinalDiv) {
        resultadoFinalDiv.innerHTML = `
            <div class="text-center py-5 my-5 animate-fade-in">
                <div class="spinner-border text-warning mb-4" style="width: 3.5rem; height: 3.5rem;" role="status">
                    <span class="visually-hidden">Carregando...</span>
                </div>
                <h4 class="fw-bold text-dark mb-2">Carregando resultados...</h4>
                <p class="text-muted">Analisando suas respostas comportamentais de facilitação.</p>
            </div>
        `;
        resultadoSection.scrollIntoView({ behavior: 'smooth' });
    }

    setTimeout(finalizarQuiz, 1500);
}

function finalizarQuiz() {
    pontuacao = { V: 0, A: 0, K: 0 };
    respostasUsuario.forEach(perfil => {
        if (pontuacao[perfil] !== undefined) pontuacao[perfil]++;
    });

    const totalRespostas = respostasUsuario.length || 1;
    
    const pctV = Math.round((pontuacao.V / totalRespostas) * 100);
    const pctA = Math.round((pontuacao.A / totalRespostas) * 100);
    const pctK = Math.round((pontuacao.K / totalRespostas) * 100);

    let maiorPontuacao = Math.max(pontuacao.V, pontuacao.A, pontuacao.K);
    let perfilDominante = "";
    let dadosPerfil = {};

    if (maiorPontuacao === pontuacao.V) {
        perfilDominante = "Visual";
        dadosPerfil = {
            icone: '<i class="bi bi-eye-fill text-warning fs-2"></i>',
            descricao: "Você lidera seus treinamentos com foco no estímulo visual. Transmite conhecimento através de diagramas, slides e recursos de alta qualidade estética.",
            recomendas: [
                "Utilize paletas de cores intencionais para segmentar tópicos.",
                "Incorpore infográficos resumidos ao final de módulos complexos.",
                "Disponibilize mapas mentais para fixação pós-treinamento."
            ]
        };
    } else if (maiorPontuacao === pontuacao.A) {
        perfilDominante = "Auditivo";
        dadosPerfil = {
            icone: '<i class="bi bi-earbuds text-warning fs-2"></i>',
            descricao: "Sua facilitação brilha na comunicação verbal. Sabe usar storytelling e discussões de forma engajadora.",
            recomendas: [
                "Crie momentos dedicados para debates direcionados e análises de causa raiz.",
                "Ouça podcasts ou conteúdos em áudio complementares pós-treinamento.",
                "Varie o ritmo e a tonalidade de voz para marcar insights críticos."
            ]
        };
    } else {
        perfilDominante = "Cinestésico";
        dadosPerfil = {
            icone: '<i class="bi bi-hand-index-thumb-fill text-warning fs-2"></i>',
            descricao: "Você prioriza a experiência prática. Seus treinamentos destacam-se pelo movimento, dinâmicas e simulações práticas.",
            recomendas: [
                "Alternar teoria com dinâmicas de aplicação imediata.",
                "Insira estudos de casos práticos ou simulações ativas de ferramentas.",
                "Utilize dinâmicas que provoquem a interação direta ou movimentação física."
            ]
        };
    }

    const stringDetalhes = `Visual: ${pctV}% | Auditivo: ${pctA}% | Cinestésico: ${pctK}%`;
    salvarNoHistorico(perfilDominante, dadosPerfil.icone, stringDetalhes);

    if (resultadoFinalDiv) {
        resultadoFinalDiv.innerHTML = `
            <div class="container-fluid w-100 px-md-2 animate-fade-in text-start mb-4" style="max-width: 1440px; margin: 0 auto;">
                <div class="row g-4">
                    <div class="col-12 col-md-6">
                        <div class="card quiz-card p-4 p-md-5 h-100 shadow-sm border-0 d-flex flex-column justify-content-between">
                            <div class="text-center mb-3">
                                <div class="mb-2">${dadosPerfil.icone}</div>
                                <h3 class="fw-bold my-1 text-dark" style="font-size: 1.6rem;">Perfil Predominante: ${perfilDominante}</h3>
                                <small class="text-muted" style="font-size: 0.8rem;">Análise Computada por: Mapa de Aprendizagem</small>
                            </div>
                            
                            <p class="text-center text-dark mb-4" style="font-size: 1.05rem; line-height: 1.5; max-width: 95%; margin: 0 auto;">
                                ${dadosPerfil.descricao}
                            </p>
                            
                            <div class="p-4 bg-light rounded-3 mt-auto">
                                <h6 class="fw-bold mb-3 text-dark" style="font-size: 0.95rem;">📊 Mapeamento Geral do seu Perfil:</h6>
                                
                                <div class="mb-3">
                                    <div class="d-flex justify-content-between mb-1 text-dark" style="font-size: 0.85rem; font-weight: 700;">
                                        <span>👁️ Perfil Visual</span>
                                        <span>${pctV}%</span>
                                    </div>
                                    <div class="progress" style="height: 8px; background-color: #e2e8f0;">
                                        <div class="progress-bar bg-warning" style="width: ${pctV}%"></div>
                                    </div>
                                </div>

                                <div class="mb-3">
                                    <div class="d-flex justify-content-between mb-1 text-dark" style="font-size: 0.85rem; font-weight: 700;">
                                        <span>🎧 Perfil Auditivo</span>
                                        <span>${pctA}%</span>
                                    </div>
                                    <div class="progress" style="height: 8px; background-color: #e2e8f0;">
                                        <div class="progress-bar bg-warning" style="width: ${pctA}%"></div>
                                    </div>
                                </div>

                                <div class="mb-0">
                                    <div class="d-flex justify-content-between mb-1 text-dark" style="font-size: 0.85rem; font-weight: 700;">
                                        <span>🤲 Perfil Cinestésico</span>
                                        <span>${pctK}%</span>
                                    </div>
                                    <div class="progress" style="height: 8px; background-color: #e2e8f0;">
                                        <div class="progress-bar bg-warning" style="width: ${pctK}%"></div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <div class="col-12 col-md-6">
                        <div class="card quiz-card p-4 p-md-5 h-100 shadow-sm border-0 d-flex flex-column justify-content-between">
                            <div class="text-center mb-3">
                                <i class="bi bi-journal-check text-warning fs-2"></i>
                                <h3 class="fw-bold my-1 text-dark" style="font-size: 1.6rem;">Plano de Facilitação</h3>
                                <small class="text-muted" style="font-size: 0.8rem;">Estratégias práticas recomendadas</small>
                            </div>
                            
                            <div class="p-4 bg-light rounded-3 flex-grow-1 d-flex flex-column justify-content-center">
                                <h6 class="fw-bold mb-3 text-dark" style="font-size: 0.95rem;">📋 Recomendações de Facilitação Prática:</h6>
                                <ul class="list-group list-group-flush bg-transparent">
                                    ${dadosPerfil.recomendas.map(rec => `
                                        <li class="list-group-item bg-transparent border-0 ps-0 py-2 text-dark d-flex align-items-start" style="font-size: 0.98rem; line-height: 1.45;">
                                            <span class="me-2">🎯</span>
                                            <span>${rec}</span>
                                        </li>
                                    `).join('')}
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="text-center d-flex gap-3 justify-content-center mt-5 mb-5 no-print flex-wrap">
                    <button class="btn btn-warning text-dark fw-bold px-4 py-2.5 rounded-pill shadow-sm" style="font-size: 0.95rem;" onclick="window.print()">
                        <i class="bi bi-file-earmark-pdf-fill"></i> Baixar PDF
                    </button>
                    <button class="btn btn-warning text-dark fw-bold px-4 py-2.5 rounded-pill shadow-sm" style="font-size: 0.95rem;" onclick="reiniciarQuiz()">
                        <i class="bi bi-arrow-clockwise"></i> Refazer Teste
                    </button>
                    <button class="btn btn-success text-white fw-bold px-4 py-2.5 rounded-pill shadow-sm" style="font-size: 0.95rem;" onclick="abrirModalAvaliacao()">
                        <i class="bi bi-star-fill me-1" style="font-size: 0.85rem;"></i> Avaliar e Encerrar
                    </button>
                </div>
            </div>
        `;
        
        const topoResultado = resultadoSection.getBoundingClientRect().top + window.pageYOffset - 90;
        window.scrollTo({
            top: topoResultado,
            behavior: 'smooth'
        });
    }
}

window.reiniciarQuiz = function() {
    if (resultadoSection) resultadoSection.classList.add('d-none');
    if (quizSection) quizSection.classList.remove('d-none');
    iniciarQuiz();
};

window.encerrarQuizTotal = function() {
    fecharModalAvaliacao();
    if (resultadoSection) resultadoSection.classList.add('d-none');
    if (quizSection) quizSection.classList.add('d-none');
    
    perguntaAtual = 0;
    pontuacao = { V: 0, A: 0, K: 0 };
    respostasUsuario = [];

    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
};

function enviarEmailRelatorio(nome, email, perfil, pctV, pctA, pctK) {
    if (typeof emailjs === 'undefined') return;

    const templateParams = {
        nome_usuario: nome,
        reply_to: email, 
        perfil_dominante: perfil,
        porcentagem_visual: pctV,
        porcentagem_auditivo: pctA,
        porcentagem_cinestesico: pctK
    };

    // Seu Template ID oficial do EmailJS inserido aqui!
    emailjs.send('service_etpa5yt', 'template_j37xjvw', templateParams)
        .then(function(response) {
            console.log('E-mail enviado:', response.status, response.text);
        }, function(error) {
            console.error('Erro de envio EmailJS:', error);
        });
}

/* ==========================================================================
   SISTEMA DE MODAL DE AVALIAÇÃO INTEGRADO (SEM PRECISAR DE BOOTSTRAP JS)
   ========================================================================== */

function criarModalAvaliacaoHTML() {
    if (document.getElementById('modalAvaliacaoSite')) return;

    const cssStyle = document.createElement('style');
    cssStyle.innerHTML = `
        .custom-modal-backdrop {
            position: fixed; top: 0; left: 0; width: 100vw; height: 100vh;
            background: rgba(0, 0, 0, 0.5); z-index: 1050; display: none;
            backdrop-filter: blur(4px); transition: 0.3s;
        }
        .custom-modal {
            position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%) scale(0.9);
            z-index: 1060; width: 90%; max-width: 500px; display: none;
            transition: 0.3s ease-in-out;
        }
        .custom-modal.show, .custom-modal-backdrop.show {
            display: block;
        }
        .custom-modal.show {
            transform: translate(-50%, -50%) scale(1);
        }
    `;
    document.head.appendChild(cssStyle);

    const modalDiv = document.createElement('div');
    modalDiv.id = 'modalAvaliacaoSite';
    modalDiv.innerHTML = `
        <div id="modalBackdrop" class="custom-modal-backdrop"></div>
        <div id="modalContainer" class="custom-modal card border-0 shadow p-4 text-center bg-white rounded-3 animate-fade-in">
            <div class="d-flex justify-content-between align-items-center mb-2">
                <h5 class="fw-bold mb-0">Avalie o nosso site!</h5>
                <button type="button" class="btn-close" onclick="fecharModalAvaliacao()"></button>
            </div>
            <p class="text-muted small">Sua opinião sobre o site e o quiz nos ajuda a melhorar a experiência geral.</p>
            
            <div class="d-flex justify-content-center gap-2 my-3 fs-1" id="areaEstrelasModal">
                <i class="bi bi-star-fill text-muted" onclick="selecionarEstrelas(1)" style="cursor: pointer; transition: 0.2s;"></i>
                <i class="bi bi-star-fill text-muted" onclick="selecionarEstrelas(2)" style="cursor: pointer; transition: 0.2s;"></i>
                <i class="bi bi-star-fill text-muted" onclick="selecionarEstrelas(3)" style="cursor: pointer; transition: 0.2s;"></i>
                <i class="bi bi-star-fill text-muted" onclick="selecionarEstrelas(4)" style="cursor: pointer; transition: 0.2s;"></i>
                <i class="bi bi-star-fill text-muted" onclick="selecionarEstrelas(5)" style="cursor: pointer; transition: 0.2s;"></i>
            </div>

            <div class="mt-2 text-start">
                <label class="form-label fw-bold small text-dark mb-1">Comentário ou Sugestão (Opcional)</label>
                <textarea id="comentarioAvaliacaoModal" class="form-control" rows="3" placeholder="O que você achou da velocidade, design ou facilidade de uso?" style="resize: none; border-radius: 8px; border: 1px solid #cbd5e1;"></textarea>
            </div>

            <button class="btn btn-warning text-dark fw-bold w-100 mt-4 py-2.5 rounded-pill shadow-sm" onclick="enviarAvaliacaoCompleta()">
                Enviar Avaliação e Concluir
            </button>
            
            <button class="btn btn-sm btn-link text-muted mt-2 text-decoration-none" onclick="encerrarQuizTotal()">
                Sair sem avaliar
            </button>

            <p id="mensagemAvaliacaoModal" class="text-success small fw-bold mt-3 d-none">🎉 Obrigado! Encerrando em instantes...</p>
        </div>
    `;
    document.body.appendChild(modalDiv);
}

window.abrirModalAvaliacao = function() {
    estrelasSelecionadas = 0;
    
    const estrelasElements = document.querySelectorAll('#areaEstrelasModal i');
    estrelasElements.forEach(el => {
        el.classList.remove('text-warning');
        el.classList.add('text-muted');
    });

    const comentarioInput = document.getElementById('comentarioAvaliacaoModal');
    if (comentarioInput) {
        comentarioInput.value = "";
        comentarioInput.disabled = false;
    }

    const msg = document.getElementById('mensagemAvaliacaoModal');
    if (msg) msg.classList.add('d-none');

    document.getElementById('modalBackdrop').classList.add('show');
    document.getElementById('modalContainer').classList.add('show');
};

window.fecharModalAvaliacao = function() {
    document.getElementById('modalBackdrop').classList.remove('show');
    document.getElementById('modalContainer').classList.remove('show');
};

window.selecionarEstrelas = function(estrelas) {
    estrelasSelecionadas = stars = estrelas;
    const estrelasElements = document.querySelectorAll('#areaEstrelasModal i');
    
    estrelasElements.forEach((el, index) => {
        if (index < estrelas) {
            el.classList.remove('text-muted');
            el.classList.add('text-warning');
        } else {
            el.classList.remove('text-warning');
            el.classList.add('text-muted');
        }
    });
};

window.enviarAvaliacaoCompleta = async function() {
    if (estrelasSelecionadas === 0) {
        alert("Por favor, selecione pelo menos 1 estrela para avaliar o site!");
        return;
    }

    const comentarioInput = document.getElementById('comentarioAvaliacaoModal');
    const comentarioTexto = comentarioInput ? comentarioInput.value.trim() : "";

    if (supabaseClient) {
        try {
            await supabaseClient.from('avaliacoes_site').insert([{ 
                estrelas: estrelasSelecionadas,
                comentario: comentarioTexto
            }]);
            
            document.getElementById('mensagemAvaliacaoModal').classList.remove('d-none');
            if (comentarioInput) comentarioInput.disabled = true;
            
            setTimeout(() => {
                encerrarQuizTotal();
            }, 2000);

        } catch (error) {
            console.error("Erro ao computar avaliação no Supabase:", error);
            encerrarQuizTotal();
        }
    } else {
        document.getElementById('mensagemAvaliacaoModal').classList.remove('d-none');
        setTimeout(() => {
            encerrarQuizTotal();
        }, 2000);
    }
};

/* ==========================================================================
   GERENCIAMENTO DE HISTÓRICO LOCAL
   ========================================================================== */

function salvarNoHistorico(perfil, icone, detalhesCalculados) {
    let historico = JSON.parse(localStorage.getItem('historicoVAK')) || [];
    
    const novoItem = {
        id: Date.now(),
        perfil: perfil,
        icone: icone,
        data: new Date().toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        }),
        detalhes: detalhesCalculados
    };

    historico.unshift(novoItem);
    localStorage.setItem('historicoVAK', JSON.stringify(historico));
    carregarHistorico();
}

function carregarHistorico() {
    if (!historicoContainer) return;
    
    let historico = JSON.parse(localStorage.getItem('historicoVAK')) || [];
    
    if (historico.length === 0) {
        historicoContainer.innerHTML = `
            <div class="text-center text-muted p-4 bg-white rounded-3 border">
                <i class="bi bi-folder-x fs-2 d-block mb-2"></i>
                Nenhum diagnóstico realizado anteriormente neste navegador.
            </div>
        `;
        return;
    }

    historicoContainer.innerHTML = `
        <div class="d-flex flex-column gap-3">
            ${historico.map(item => `
                <div class="d-flex align-items-center justify-content-between p-3 bg-white rounded-3 border animate-fade-in shadow-sm">
                    <div class="d-flex align-items-center gap-3">
                        <span class="fs-4 bg-light p-2 rounded-circle d-inline-flex justify-content-center align-items-center" style="width:50px; height:50px;">
                            ${item.icone}
                        </span>
                        <div>
                            <h6 class="fw-bold mb-0 text-dark">Perfil Predominante: ${item.perfil}</h6>
                            <small class="text-muted d-block">${item.data} — ${item.detalhes}</small>
                        </div>
                    </div>
                </div>
            `).join('')}
            <div class="text-center mt-2 no-print">
                <button class="btn btn-sm btn-link text-danger text-decoration-none fw-medium" onclick="limparHistorico()">
                    <i class="bi bi-trash3-fill"></i> Limpar todo o histórico
                </button>
            </div>
        </div>
    `;
}

window.limparHistorico = function() {
    if (confirm("Tem certeza que deseja apagar todo o seu histórico de testes?")) {
        localStorage.removeItem('historicoVAK');
        carregarHistorico();
    }
};