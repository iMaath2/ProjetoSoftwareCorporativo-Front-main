import { useState, useEffect } from 'react';
import api from './services/api';

function TaskModal({ tarefa, onClose, onUpdate, usuarioLogado, listaUsuarios }) {   
    const [activeTab, setActiveTab] = useState('detalhes');
    const [titulo, setTitulo] = useState(tarefa.titulo);
    const [descricao, setDescricao] = useState(tarefa.descricao || '');
    const [responsavelId, setResponsavelId] = useState(tarefa.responsavel?.id || '');
    
    // Data ajustada ao fuso local
    const [dataHoras, setDataHoras] = useState(() => {
        const hoje = new Date();
        const offset = hoje.getTimezoneOffset() * 60000;
        const dataLocal = new Date(hoje.getTime() - offset);
        return dataLocal.toISOString().split('T')[0];
    });

    const [horas, setHoras] = useState('');
    const [novoComentario, setNovoComentario] = useState('');
    
    // Agora o 'historico' contém tudo, e filtramos na renderização
    const [todosComentarios, setTodosComentarios] = useState([]); 
    
    const [totalHoras, setTotalHoras] = useState(0);
    const [listaRegistros, setListaRegistros] = useState([]); 

    useEffect(() => {
        if (tarefa.id) carregarDetalhes();
    }, [tarefa]);

    const carregarDetalhes = async () => {
        try {
            const res = await api.get(`/tarefas/${tarefa.id}`);
            // Ordena do mais recente para o mais antigo
            const listaOrdenada = (res.data.comentarios || []).sort((a, b) => 
                new Date(b.dataCriacao) - new Date(a.dataCriacao)
            );
            setTodosComentarios(listaOrdenada);
            
            const registros = res.data.registrosHoras || [];
            const total = registros.reduce((acc, curr) => acc + curr.horas, 0);
            setTotalHoras(total);
            setListaRegistros(registros);
        } catch (error) {
            console.error("Erro ao carregar detalhes", error);
        }
    };

    const handleSalvarEdicao = async () => {
        try {
            await api.put(`/tarefas/${tarefa.id}?idExecutor=${usuarioLogado.id}`, { titulo, descricao });
            if (responsavelId && String(responsavelId) !== String(tarefa.responsavel?.id)) {
                await api.patch(`/tarefas/${tarefa.id}/responsavel/${responsavelId}?idExecutor=${usuarioLogado.id}`);
            }
            alert('Tarefa atualizada!');
            onUpdate(); 
            onClose();
        } catch (error) {
            alert('Erro ao atualizar.');
        }
    };

    const handleRegistrarHoras = async () => {
        if (!horas || horas <= 0) return alert('Informe horas válidas');
        try {
            await api.post(`/tarefas/${tarefa.id}/horas`, {
                horas: parseFloat(horas),
                data: dataHoras,
                usuarioId: usuarioLogado.id
            });
            setHoras('');
            alert('Horas registradas!');
            carregarDetalhes();
        } catch (error) {
            const msg = error.response?.data || 'Erro ao registrar horas.';
            alert(msg);
        }
    };

    const handleComentar = async () => {
        if (!novoComentario.trim()) return;
        try {
            await api.post(`/tarefas/${tarefa.id}/comentarios`, {
                texto: novoComentario,
                autorId: usuarioLogado.id
            });
            setNovoComentario('');
            carregarDetalhes();
        } catch (error) {
            alert('Erro ao comentar.');
        }
    };

    const formatarData = (dataString) => {
        if (!dataString) return '-';
        return new Date(dataString).toLocaleString('pt-BR');
    };

    const isLogDoSistema = (texto) => {
            const logs = [
                "Moveu a tarefa", 
                "Responsável alterado", 
                "Criada via", 
                "Concluída em",
                "Tarefa criada",           
                "Alterou o título",        
                "Atualizou a descrição",   
                "Registrou",               
                "Editou um registro",     
                "Excluiu um registro"      
            ];
            return logs.some(l => texto.includes(l));
        };
    const listaLogsSistema = todosComentarios.filter(c => isLogDoSistema(c.texto));
    const listaComentariosUsuario = todosComentarios.filter(c => !isLogDoSistema(c.texto));

    return (
        <div className="modal show d-block" style={{backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 1050}}>
            <div className="modal-dialog modal-lg">
                <div className="modal-content">
                    <div className="modal-header bg-light">
                        <h5 className="modal-title">Tarefa #{tarefa.id}</h5>
                        <button className="btn-close" onClick={onClose}></button>
                    </div>
                    <div className="modal-body">
                        
                        {/* Menu de Abas (Agora com 4 opções) */}
                        <ul className="nav nav-tabs nav-fill mb-3">
                            <li className="nav-item">
                                <button className={`nav-link ${activeTab === 'detalhes' ? 'active fw-bold' : ''}`} onClick={() => setActiveTab('detalhes')}>Detalhes</button>
                            </li>
                            <li className="nav-item">
                                <button className={`nav-link ${activeTab === 'horas' ? 'active fw-bold' : ''}`} onClick={() => setActiveTab('horas')}>Horas</button>
                            </li>
                            <li className="nav-item">
                                <button className={`nav-link ${activeTab === 'comentarios' ? 'active fw-bold' : ''}`} onClick={() => setActiveTab('comentarios')}>Comentários</button>
                            </li>
                            <li className="nav-item">
                                <button className={`nav-link ${activeTab === 'historico' ? 'active fw-bold' : ''}`} onClick={() => setActiveTab('historico')}>Histórico</button>
                            </li>
                        </ul>

                        {/* --- ABA DETALHES --- */}
                        {activeTab === 'detalhes' && (
                            <div className="p-2">
                                <div className="mb-3">
                                    <label className="fw-bold small text-muted">TÍTULO</label>
                                    <input className="form-control" value={titulo} onChange={e => setTitulo(e.target.value)} />
                                </div>
                                <div className="mb-3">
                                    <label className="fw-bold small text-muted">DESCRIÇÃO</label>
                                    <textarea className="form-control" rows="4" value={descricao} onChange={e => setDescricao(e.target.value)} />
                                </div>
                                <div className="mb-3">
                                    <label className="fw-bold small text-muted">RESPONSÁVEL</label>
                                    <select className="form-select" value={responsavelId} onChange={e => setResponsavelId(e.target.value)}>
                                        <option value="">-- Sem responsável --</option>
                                        {listaUsuarios.map(u => <option key={u.id} value={u.id}>{u.nome}</option>)}
                                    </select>
                                </div>
                                {tarefa.dataConclusao && (
                                    <div className="alert alert-success mt-3 shadow-sm border-0">
                                        <i className="bi bi-check-circle-fill me-2"></i>
                                        Tarefa concluída em <strong>{formatarData(tarefa.dataConclusao)}</strong>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* --- ABA HORAS --- */}
                        {activeTab === 'horas' && (
                            <div className="p-2">
                                <div className="card bg-primary text-white mb-3 text-center p-3 shadow-sm border-0">
                                    <h2 className="m-0">{totalHoras.toFixed(2)}h</h2>
                                    <small>Tempo Total Investido</small>
                                </div>

                                <div className="row g-2 align-items-end mb-4 border-bottom pb-3">
                                    <div className="col-4">
                                        <label className="small fw-bold">Data</label>
                                        <input type="date" className="form-control" value={dataHoras} onChange={e => setDataHoras(e.target.value)} />
                                    </div>
                                    <div className="col-4">
                                        <label className="small fw-bold">Horas</label>
                                        <input type="number" step="0.5" className="form-control" value={horas} onChange={e => setHoras(e.target.value)} />
                                    </div>
                                    <div className="col-4">
                                        <button className="btn btn-outline-primary w-100" onClick={handleRegistrarHoras}>
                                            <i className="bi bi-plus-circle me-1"></i> Lançar
                                        </button>
                                    </div>
                                </div>

                                <h6 className="text-muted small fw-bold">EXTRATO DETALHADO</h6>
                                <div className="table-responsive">
                                    <table className="table table-sm table-hover">
                                        <thead className="table-light">
                                            <tr><th>Quem</th><th>Quando</th><th className="text-end">Qtd</th></tr>
                                        </thead>
                                        <tbody>
                                            {listaRegistros.map(reg => (
                                                <tr key={reg.id}>
                                                    <td>{reg.usuario?.nome}</td>
                                                    <td>{new Date(reg.dataRegistro).toLocaleDateString()}</td>
                                                    <td className="text-end fw-bold">{reg.horas}h</td>
                                                </tr>
                                            ))}
                                            {listaRegistros.length === 0 && (
                                                <tr><td colSpan="3" className="text-center text-muted p-2">Sem registros ainda.</td></tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* --- ABA COMENTÁRIOS (Chat da Equipe) --- */}
                        {activeTab === 'comentarios' && (
                            <div className="d-flex flex-column" style={{height: '400px'}}>
                                <div className="flex-grow-1 overflow-auto mb-3 pe-2">
                                    {listaComentariosUsuario.map(c => (
                                        <div key={c.id} className="d-flex w-100 mb-3">
                                            <div className="bg-white border rounded p-2 w-100 shadow-sm">
                                                <div className="d-flex justify-content-between mb-1">
                                                    <strong className="text-primary">{c.autor?.nome}</strong>
                                                    <small className="text-muted">{formatarData(c.dataCriacao)}</small>
                                                </div>
                                                <p className="mb-0 text-dark">{c.texto}</p>
                                            </div>
                                        </div>
                                    ))}
                                    {listaComentariosUsuario.length === 0 && (
                                        <p className="text-center text-muted mt-5">Nenhum comentário da equipe.</p>
                                    )}
                                </div>
                                
                                <div className="mt-auto border-top pt-3">
                                    <div className="input-group">
                                        <input 
                                            type="text" 
                                            className="form-control" 
                                            placeholder="Digite um comentário..." 
                                            value={novoComentario} 
                                            onChange={e => setNovoComentario(e.target.value)} 
                                            onKeyDown={e => e.key === 'Enter' && handleComentar()}
                                        />
                                        <button className="btn btn-primary" onClick={handleComentar}>
                                            <i className="bi bi-send-fill"></i>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* --- ABA HISTÓRICO (Logs do Sistema - Apenas Leitura) --- */}
                        {activeTab === 'historico' && (
                            <div className="d-flex flex-column" style={{height: '400px', overflowY: 'auto'}}>
                                {listaLogsSistema.map(c => (
                                    <div key={c.id} className="d-flex mb-3 justify-content-center">
                                        <div className="text-center text-muted small bg-light rounded-pill px-3 py-2 border w-75">
                                            <i className="bi bi-clock-history me-2"></i>
                                            <strong>{c.autor?.nome}</strong> {c.texto.toLowerCase()}
                                            <div className="opacity-50 mt-1" style={{fontSize: '0.75rem'}}>
                                                {formatarData(c.dataCriacao)}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {listaLogsSistema.length === 0 && (
                                    <p className="text-center text-muted mt-5">Nenhum histórico de alterações.</p>
                                )}
                            </div>
                        )}

                    </div>
                    <div className="modal-footer bg-light">
                        {activeTab === 'detalhes' && <button className="btn btn-success" onClick={handleSalvarEdicao}>Salvar Tudo</button>}
                        <button className="btn btn-secondary" onClick={onClose}>Fechar</button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default TaskModal;