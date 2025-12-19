import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from './services/api';
import TaskModal from './TaskModal';

function Kanban() {
    const { id } = useParams();
    const [projeto, setProjeto] = useState(null);
    const [tarefas, setTarefas] = useState([]);
    const [novoTitulo, setNovoTitulo] = useState('');
    
    const usuario = JSON.parse(localStorage.getItem('usuario'));
    const [listaUsuarios, setListaUsuarios] = useState([]);
    const [responsavelId, setResponsavelId] = useState(usuario ? usuario.id : '');
    
    // Estado para o Modal
    const [tarefaSelecionada, setTarefaSelecionada] = useState(null);

    const navigate = useNavigate();

    useEffect(() => {
        if (!usuario) {
            navigate('/');
            return;
        }
        carregarDados();
        carregarUsuarios();
    }, [id]);

    const carregarDados = async () => {
        try {
            const res = await api.get(`/projetos/${id}`);
            setProjeto(res.data);
            setTarefas(res.data.tarefas || []);
        } catch (error) {
            console.error(error);
            alert('Erro ao carregar projeto');
            navigate('/projetos');
        }
    };

    const carregarUsuarios = async () => {
        try {
            const res = await api.get('/usuarios');
            setListaUsuarios(res.data);
        } catch (error) {
            console.error("Erro ao carregar usuários", error);
        }
    };

    const getTarefasPorEtapa = (etapaId) => {
        return tarefas.filter(t => t.etapaAtual.id === etapaId);
    };

    const criarTarefa = async () => {
        if (!novoTitulo) return;
        try {
            await api.post('/tarefas', {
                titulo: novoTitulo,
                descricao: "Descrição pendente...", 
                projetoId: id,
                criadorId: usuario.id,
                responsavelId: responsavelId 
            });
            setNovoTitulo('');
            carregarDados(); 
        } catch (error) {
            console.error(error);
            alert('Erro ao criar tarefa');
        }
    };

    const moverTarefa = async (e, tarefaId, ordemDestino) => {
        e.stopPropagation(); // Evita abrir o modal ao clicar na seta
        const etapaDestino = projeto.fluxoTrabalho.etapas.find(e => e.ordem === ordemDestino);
        if (!etapaDestino) return;

        try {
            await api.patch(`/tarefas/${tarefaId}/mover/${etapaDestino.id}?idExecutor=${usuario.id}`);
            carregarDados();
        } catch (error) {
            console.error(error);
            alert('Erro ao mover tarefa');
        }
    };

    const handleExcluir = async (e, tarefaId) => {
        e.stopPropagation(); // Evita abrir o modal ao clicar no X
        if (!window.confirm("Tem certeza que deseja excluir esta tarefa?")) return;

        try {
            await api.delete(`/tarefas/${tarefaId}?idExecutor=${usuario.id}`);
            carregarDados();
        } catch (error) {
            const msg = error.response?.data || 'Erro ao excluir tarefa.';
            alert(msg);
        }
    };

    if (!projeto) return <div className="container mt-5 text-center">Carregando...</div>;

    if (!projeto.fluxoTrabalho) return (
        <div className="container mt-4 alert alert-warning">
            Este projeto não tem Fluxo de Trabalho.
        </div>
    );

    return (
        <div className="container-fluid mt-4">
            <div className="mb-4">
                <h3>{projeto.nome}</h3>
                <div className="card p-3 bg-light shadow-sm">
                    <div className="row g-2 align-items-center">
                        <div className="col-md-5">
                            <input type="text" className="form-control" placeholder="Título da nova tarefa..." value={novoTitulo} onChange={e => setNovoTitulo(e.target.value)} />
                        </div>
                        <div className="col-md-3">
                            <select className="form-select" value={responsavelId} onChange={e => setResponsavelId(e.target.value)}>
                                {listaUsuarios.map(u => <option key={u.id} value={u.id}>{u.nome}</option>)}
                            </select>
                        </div>
                        <div className="col-md-2">
                            <button className="btn btn-success w-100" onClick={criarTarefa}>+ Adicionar</button>
                        </div>
                        <div className="col-md-2">
                            <button className="btn btn-secondary w-100" onClick={() => navigate('/projetos')}>Voltar</button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="row flex-nowrap overflow-auto pb-3" style={{ minHeight: '70vh' }}>
                {projeto.fluxoTrabalho.etapas.map(etapa => (
                    <div key={etapa.id} className="col-md-3" style={{ minWidth: '260px' }}>
                        <div className="card h-100 border-0 shadow-sm" style={{backgroundColor: '#f8f9fa'}}>
                            <div className="card-header fw-bold text-center text-uppercase bg-white border-bottom">
                                {etapa.nome}
                            </div>
                            <div className="card-body p-2">
                                {getTarefasPorEtapa(etapa.id).map(tarefa => (
                                    <div 
                                        key={tarefa.id} 
                                        className="card mb-2 border-0 shadow-sm"
                                        onClick={() => setTarefaSelecionada(tarefa)}
                                        style={{cursor: 'pointer', transition: 'transform 0.2s'}}
                                        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.02)'}
                                        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                                    >
                                        <div className="card-body p-3">
                                            <div className="d-flex justify-content-between align-items-start">
                                                <h6 className="card-title mb-1 text-truncate" style={{maxWidth: '85%'}}>{tarefa.titulo}</h6>
                                                <button className="btn btn-sm text-danger p-0" style={{lineHeight: '10px', fontSize: '1.2rem'}} onClick={(e) => handleExcluir(e, tarefa.id)}>&times;</button>
                                            </div>
                                            <p className="card-text small text-muted mb-3">
                                                Resp: {tarefa.responsavel ? tarefa.responsavel.nome : 'Ninguém'}
                                            </p>
                                            <div className="d-flex justify-content-between mt-2">
                                                <button className="btn btn-sm btn-outline-secondary" disabled={etapa.ordem === 1} onClick={(e) => moverTarefa(e, tarefa.id, etapa.ordem - 1)}>&larr;</button>
                                                <button className="btn btn-sm btn-outline-secondary" disabled={etapa.ordem === projeto.fluxoTrabalho.etapas.length} onClick={(e) => moverTarefa(e, tarefa.id, etapa.ordem + 1)}>&rarr;</button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Renderiza o Modal se houver tarefa selecionada */}
            {tarefaSelecionada && (
                <TaskModal 
                    tarefa={tarefaSelecionada}
                    onClose={() => setTarefaSelecionada(null)}
                    onUpdate={() => { carregarDados(); setTarefaSelecionada(null); }}
                    usuarioLogado={usuario}
                    listaUsuarios={listaUsuarios}
                />
            )}
        </div>
    );
}

export default Kanban;