import { useEffect, useState } from 'react';
import api from './services/api';
import { useNavigate } from 'react-router-dom';

function Projetos() {
    const [projetos, setProjetos] = useState([]);
    const [showModal, setShowModal] = useState(false);
    const [novoProjeto, setNovoProjeto] = useState({ nome: '', descricao: '' });
    
    const navigate = useNavigate();
    const usuario = JSON.parse(localStorage.getItem('usuario'));

    useEffect(() => {
        if (!usuario) {
            navigate('/');
        } else {
            carregarProjetos();
        }
    }, []);

    const carregarProjetos = async () => {
        try {
            const res = await api.get('/projetos');
            setProjetos(res.data);
        } catch (error) {
            console.error("Erro ao carregar projetos", error);
        }
    };

    const handleLogout = () => {
        localStorage.removeItem('usuario'); 
        navigate('/'); 
    };

    const criarProjeto = async (e) => {
        e.preventDefault();
        try {
            const resProj = await api.post('/projetos', {
                nome: novoProjeto.nome,
                descricao: novoProjeto.descricao,
                gerenteId: usuario.id
            });
            
            // Tenta criar/vincular fluxo padrão
            let idFluxo = 1;
            try {
                const resFluxo = await api.post('/fluxos/padrao');
                idFluxo = resFluxo.data.id;
            } catch (err) { /* Ignora se já existir */ }

            await api.post(`/projetos/${resProj.data.id}/fluxo/${idFluxo}?idExecutor=${usuario.id}`);

            alert('Projeto criado!');
            setShowModal(false);
            setNovoProjeto({ nome: '', descricao: '' });
            carregarProjetos();
        } catch (error) {
            console.error(error);
            alert('Erro ao criar. Verifique se você é GERENTE ou ADMIN.');
        }
    };

    return (
        <div className="container mt-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2 className="mb-0">Olá, {usuario?.nome}</h2>
                
                <div>
                    <button className="btn btn-primary me-2" onClick={() => setShowModal(!showModal)}>
                        {showModal ? 'Cancelar' : '+ Novo Projeto'}
                    </button>

                    {usuario?.papel === 'ADMIN' && (
                        <button className="btn btn-warning me-2" onClick={() => navigate('/usuarios')}>
                            Gerir Utilizadores
                        </button>
                    )}

                    <button className="btn btn-outline-danger" onClick={handleLogout}>
                        Sair
                    </button>
                </div>
            </div>

            {showModal && (
                <div className="card mb-4 p-3 bg-light shadow-sm">
                    <form onSubmit={criarProjeto}>
                        <div className="row g-2">
                            <div className="col-md-4">
                                <input 
                                    placeholder="Nome do Projeto" 
                                    className="form-control" 
                                    required
                                    value={novoProjeto.nome} 
                                    onChange={e => setNovoProjeto({...novoProjeto, nome: e.target.value})} 
                                />
                            </div>
                            <div className="col-md-5">
                                <input 
                                    placeholder="Descrição" 
                                    className="form-control"
                                    value={novoProjeto.descricao} 
                                    onChange={e => setNovoProjeto({...novoProjeto, descricao: e.target.value})} 
                                />
                            </div>
                            <div className="col-md-3">
                                <button className="btn btn-success w-100">Salvar Projeto</button>
                            </div>
                        </div>
                    </form>
                </div>
            )}

            <h4 className="text-muted mb-3">Meus Projetos</h4>
            <div className="row">
                {projetos.map(projeto => {
                    // Lógica de Permissão Simplificada e Robusta
                    const meuPapel = usuario?.papel;
                    const meuId = usuario?.id;
                    const idGerente = projeto.gerente?.id;
                    
                    // Verifica se é dono comparando strings para evitar erros de tipo (1 vs "1")
                    const souDono = String(meuId) === String(idGerente);
                    const souAdmin = meuPapel === 'ADMIN';
                    
                    const podeExcluir = souAdmin || (meuPapel === 'GERENTE' && souDono);

                    return (
                        <div key={projeto.id} className="col-md-4 mb-3">
                            <div className="card h-100 shadow-sm border-0">
                                <div className="card-body">
                                    <div className="d-flex justify-content-between align-items-start mb-2">
                                        <h5 className="card-title fw-bold text-primary">{projeto.nome}</h5>
                                        
                                        {/* Botão de Excluir (Ícone Lixeira) */}
                                        {podeExcluir && (
                                            <button 
                                                className="btn btn-link text-danger p-0" 
                                                onClick={(e) => {
                                                    e.stopPropagation(); 
                                                    if(window.confirm(`Tem certeza que deseja excluir o projeto "${projeto.nome}"? Todas as tarefas serão perdidas.`)) {
                                                        api.delete(`/projetos/${projeto.id}?idExecutor=${usuario.id}`)
                                                            .then(() => {
                                                                alert('Projeto excluído com sucesso!');
                                                                carregarProjetos();
                                                            })
                                                            .catch(err => {
                                                                console.error(err);
                                                                alert(err.response?.data || 'Erro ao excluir projeto.');
                                                            });
                                                    }
                                                }}
                                                title="Excluir Projeto"
                                            >
                                                <i className="bi bi-trash" style={{ fontSize: '1.2rem' }}></i>
                                            </button>
                                        )}
                                    </div>
                                    
                                    <p className="card-text text-muted small mb-3">
                                        {projeto.descricao || 'Sem descrição'}
                                    </p>
                                    
                                    <div className="d-flex justify-content-between align-items-center mt-3">
                                        <small className="text-secondary">
                                            <i className="bi bi-person-circle me-1"></i>
                                            {projeto.gerente?.nome || 'Sem Gerente'}
                                        </small>
                                        <button 
                                            onClick={() => navigate(`/kanban/${projeto.id}`)} 
                                            className="btn btn-sm btn-outline-primary rounded-pill px-3"
                                        >
                                            Abrir Quadro <i className="bi bi-arrow-right ms-1"></i>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}

                {projetos.length === 0 && (
                    <div className="col-12 text-center text-muted mt-5">
                        <p>Nenhum projeto encontrado. Crie o primeiro acima!</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Projetos;