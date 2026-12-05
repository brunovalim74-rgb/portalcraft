import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment, Grid, OrbitControls, TransformControls } from '@react-three/drei'
import * as THREE from 'three'
import {
  Box, ChevronDown, CircleHelp, Copy, Download, Eye, EyeOff, FilePlus2,
  FolderOpen, Grid3X3, Hammer, Layers3, Minus, MousePointer2, Move3D,
  Rotate3D, Save, Settings2, Trash2, TreePine, Undo2, Redo2, X
} from 'lucide-react'

const initialPieces = [
  { id: 'bamboo-left', name: 'Bambu esquerdo', material: 'bamboo', length: 3.2, diameter: 0.09, position: [-1.35, 1.6, 0], rotation: [0, 0, 0] },
  { id: 'bamboo-right', name: 'Bambu direito', material: 'bamboo', length: 3.2, diameter: 0.09, position: [1.35, 1.6, 0], rotation: [0, 0, 0] },
  { id: 'header', name: 'Travessa superior', material: 'wood', length: 2.8, diameter: 0.12, position: [0, 3.15, 0], rotation: [0, 0, Math.PI / 2] },
  { id: 'base-left', name: 'Travessa inferior esquerda', material: 'wood', length: 1.1, diameter: 0.1, position: [-1.35, 0.35, 0], rotation: [0, 0, Math.PI / 2] },
  { id: 'base-right', name: 'Travessa inferior direita', material: 'wood', length: 1.1, diameter: 0.1, position: [1.35, 0.35, 0], rotation: [0, 0, Math.PI / 2] },
]

const materialInfo = {
  bamboo: { label: 'Bambu', color: '#b5a06b', roughness: 0.82 },
  wood: { label: 'Madeira', color: '#805638', roughness: 0.9 },
  rope: { label: 'Corda', color: '#c9b58a', roughness: 1 },
  panel: { label: 'Painel', color: '#b58b5a', roughness: 0.72 },
}

function makeId() {
  return globalThis.crypto?.randomUUID?.() ?? `piece-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function Piece({ piece, selected, onSelect, transformMode, onTransformEnd }) {
  const groupRef = useRef()
  const info = materialInfo[piece.material] ?? materialInfo.bamboo
  const [x, y, z] = piece.position
  const [rx, ry, rz] = piece.rotation
  const radius = piece.diameter / 2
  const geometry = (
    <group
      ref={groupRef}
      position={[x, y, z]}
      rotation={[rx, ry, rz]}
      onClick={(event) => { event.stopPropagation(); onSelect(piece.id) }}
    >
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[radius * 0.94, radius, piece.length, 20, 1]} />
        <meshStandardMaterial color={selected ? '#e6b94f' : info.color} roughness={info.roughness} />
      </mesh>
      {piece.material === 'bamboo' && Array.from({ length: Math.max(1, Math.floor(piece.length / 0.55)) }, (_, i) => {
        const segments = Math.floor(piece.length / 0.55)
        const yy = -piece.length / 2 + (i + 1) * (piece.length / (segments + 1))
        return (
          <mesh key={i} position={[0, yy, 0]} castShadow>
            <torusGeometry args={[radius * 1.015, Math.max(0.006, radius * 0.07), 6, 20]} />
            <meshStandardMaterial color={selected ? '#f2d27b' : '#796a43'} roughness={0.9} />
          </mesh>
        )
      })}
      {selected && (
        <mesh>
          <cylinderGeometry args={[radius * 1.18, radius * 1.18, piece.length * 1.015, 16, 1, true]} />
          <meshBasicMaterial color="#f4c451" wireframe transparent opacity={0.65} />
        </mesh>
      )}
    </group>
  )
  return selected ? (
    <TransformControls mode={transformMode} onMouseUp={() => onTransformEnd(piece.id, groupRef.current)}>
      {geometry}
    </TransformControls>
  ) : geometry
}

function Scene({ pieces, selectedId, setSelectedId, showGrid, transformMode, onTransformEnd }) {
  return (
    <>
      <color attach="background" args={['#dce4e8']} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[6, 9, 5]} intensity={2.1} castShadow shadow-mapSize={[2048, 2048]} />
      <Environment preset="warehouse" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#d5ddd5" roughness={1} />
      </mesh>
      {showGrid && <Grid args={[30, 30]} cellSize={1} cellThickness={0.6} cellColor="#9aa9a8" sectionSize={5} sectionThickness={1.1} sectionColor="#71818a" fadeDistance={45} infiniteGrid />}
      {pieces.map(piece => (
        <Piece
          key={piece.id}
          piece={piece}
          selected={selectedId === piece.id}
          onSelect={setSelectedId}
          transformMode={transformMode}
          onTransformEnd={onTransformEnd}
        />
      ))}
      <ContactShadows position={[0, 0, 0]} opacity={0.3} scale={18} blur={2.5} far={8} />
      <OrbitControls makeDefault target={[0, 1.5, 0]} minDistance={2} maxDistance={35} maxPolarAngle={Math.PI / 2 - 0.04} />
    </>
  )
}

function Field({ label, value, onChange, step = 0.1, min }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input type="number" value={Number.isFinite(value) ? Number(value.toFixed(3)) : 0} step={step} min={min}
        onChange={event => onChange(Number(event.target.value))} />
    </label>
  )
}

export default function App() {
  const [pieces, setPieces] = useState(initialPieces)
  const [selectedId, setSelectedId] = useState('bamboo-left')
  const [projectName, setProjectName] = useState('Meu primeiro portal')
  const [showGrid, setShowGrid] = useState(true)
  const [transformMode, setTransformMode] = useState('translate')
  const [savedAt, setSavedAt] = useState('')
  const [notice, setNotice] = useState('Bem-vindo ao PortalCraft')
  const fileRef = useRef(null)
  const selected = pieces.find(piece => piece.id === selectedId) ?? null
  const totalLength = useMemo(() => pieces.reduce((sum, piece) => sum + piece.length, 0), [pieces])

  const commitTransform = useCallback((id, object) => {
    if (!object) return
    const position = object.position.toArray()
    const rotation = object.rotation.toArray().slice(0, 3)
    const scale = object.scale.toArray()
    object.scale.set(1, 1, 1)
    setPieces(current => current.map(piece => piece.id === id ? {
      ...piece,
      position,
      rotation,
      length: Math.max(0.01, piece.length * scale[1]),
      diameter: Math.max(0.005, piece.diameter * Math.max(scale[0], scale[2])),
    } : piece))
  }, [])

  const updateSelected = useCallback((key, value) => {
    if (!selectedId) return
    setPieces(current => current.map(piece => piece.id === selectedId ? { ...piece, [key]: value } : piece))
  }, [selectedId])

  const addPiece = (material = 'bamboo') => {
    const count = pieces.filter(piece => piece.material === material).length + 1
    const piece = {
      id: makeId(), name: `${materialInfo[material].label} ${count}`, material,
      length: material === 'rope' ? 1.5 : 3,
      diameter: material === 'panel' ? 0.08 : material === 'rope' ? 0.025 : 0.09,
      position: [0, 1.5, 0], rotation: [0, 0, 0],
    }
    setPieces(current => [...current, piece])
    setSelectedId(piece.id)
    setNotice(`${materialInfo[material].label} adicionado`)
  }

  const duplicateSelected = () => {
    if (!selected) return
    const copy = { ...selected, id: makeId(), name: `${selected.name} (cópia)`, position: [selected.position[0] + 0.35, selected.position[1], selected.position[2] + 0.35] }
    setPieces(current => [...current, copy])
    setSelectedId(copy.id)
    setNotice('Peça duplicada')
  }

  const removeSelected = () => {
    if (!selected) return
    setPieces(current => current.filter(piece => piece.id !== selectedId))
    setSelectedId(null)
    setNotice('Peça removida')
  }

  const saveProject = () => {
    const data = { app: 'PortalCraft', version: 1, projectName, units: 'meters', pieces, updatedAt: new Date().toISOString() }
    try {
      localStorage.setItem('portalcraft-project-v1', JSON.stringify(data))
      setSavedAt(new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))
      setNotice('Projeto salvo neste navegador')
    } catch {
      setNotice('Não foi possível salvar neste navegador')
    }
  }

  const loadProject = () => {
    try {
      const raw = localStorage.getItem('portalcraft-project-v1')
      if (!raw) { setNotice('Nenhum projeto salvo neste navegador'); return }
      const data = JSON.parse(raw)
      if (!Array.isArray(data.pieces)) throw new Error('Formato inválido')
      setPieces(data.pieces)
      setProjectName(data.projectName || 'Projeto importado')
      setSelectedId(data.pieces[0]?.id ?? null)
      setNotice('Projeto carregado')
    } catch {
      setNotice('Não foi possível carregar o projeto')
    }
  }

  const exportProject = () => {
    const data = { app: 'PortalCraft', version: 1, projectName, units: 'meters', pieces, exportedAt: new Date().toISOString() }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'portal'}.portalcraft.json`
    anchor.click()
    URL.revokeObjectURL(url)
    setNotice('Projeto exportado em JSON')
  }

  const importProject = event => {
    const file = event.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result)
        if (!Array.isArray(data.pieces)) throw new Error('Formato inválido')
        setPieces(data.pieces)
        setProjectName(data.projectName || file.name.replace(/\.json$/i, ''))
        setSelectedId(data.pieces[0]?.id ?? null)
        setNotice('Projeto importado com sucesso')
      } catch {
        setNotice('Arquivo inválido. Selecione um projeto PortalCraft.')
      }
      event.target.value = ''
    }
    reader.readAsText(file)
  }

  useEffect(() => {
    const saved = localStorage.getItem('portalcraft-project-v1')
    if (!saved) return
    try {
      const data = JSON.parse(saved)
      if (Array.isArray(data.pieces)) {
        setPieces(data.pieces)
        setProjectName(data.projectName || 'Meu primeiro portal')
        setSelectedId(data.pieces[0]?.id ?? null)
      }
    } catch { /* mantém o projeto de demonstração */ }
  }, [])

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><TreePine size={21} /></div>
          <div><strong>PORTAL<span>CRAFT</span></strong><small>ESTÚDIO DE CONSTRUÇÃO 3D</small></div>
        </div>
        <div className="project-title">
          <input aria-label="Nome do projeto" value={projectName} onChange={e => setProjectName(e.target.value)} />
          <span>Escala real · metros</span>
        </div>
        <div className="top-actions">
          <button className="icon-button" title="Carregar projeto salvo" onClick={loadProject}><FolderOpen size={17}/></button>
          <button className="icon-button" title="Importar arquivo JSON" onClick={() => fileRef.current?.click()}><Download size={17}/></button>
          <button className="icon-button" title="Exportar projeto JSON" onClick={exportProject}><Download size={17}/></button>
          <button className="primary-button" onClick={saveProject}><Save size={16}/> Salvar</button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={importProject}/>
        </div>
      </header>

      <div className="workspace">
        <aside className="left-panel">
          <div className="panel-heading"><span>BIBLIOTECA</span><Layers3 size={16}/></div>
          <section className="library-section">
            <div className="section-label">MATERIAIS</div>
            <button className="material-item" onClick={() => addPiece('bamboo')}><span className="material-swatch bamboo-swatch"/> <span><b>Bambu</b><small>Varas e colmos</small></span><span className="add-symbol">+</span></button>
            <button className="material-item" onClick={() => addPiece('wood')}><span className="material-swatch wood-swatch"/> <span><b>Madeira</b><small>Caibros e troncos</small></span><span className="add-symbol">+</span></button>
            <button className="material-item" onClick={() => addPiece('rope')}><span className="material-swatch rope-swatch"/> <span><b>Corda</b><small>Amarrações</small></span><span className="add-symbol">+</span></button>
            <button className="material-item" onClick={() => addPiece('panel')}><span className="material-swatch panel-swatch"/> <span><b>Painel</b><small>Placas e acabamentos</small></span><span className="add-symbol">+</span></button>
          </section>
          <section className="library-section">
            <div className="section-label">MÓDULOS INICIAIS</div>
            <button className="module-card" onClick={() => { setPieces(initialPieces); setSelectedId(initialPieces[0].id); setNotice('Portal de demonstração carregado') }}>
              <div className="module-preview"><span/><span/><i/></div>
              <span><b>Portal de demonstração</b><small>Estrutura básica · bambu e madeira</small></span>
            </button>
            <button className="text-button" onClick={() => { setPieces([]); setSelectedId(null); setNotice('Área de construção limpa') }}><FilePlus2 size={15}/> Começar do zero</button>
          </section>
          <div className="left-footer"><CircleHelp size={15}/> <span>Arraste para girar a câmera · Scroll para zoom</span></div>
        </aside>

        <section className="viewport">
          <div className="viewport-toolbar">
            <div className="view-label"><span className="live-dot"/> CENA 3D <span className="divider-dot">/</span> PERSPECTIVA</div>
            <div className="view-tools">
              <button className={transformMode === 'translate' ? 'tool-active' : ''} title="Mover peça" onClick={() => setTransformMode('translate')}><Move3D size={16}/></button>
              <button className={transformMode === 'rotate' ? 'tool-active' : ''} title="Rotacionar peça" onClick={() => setTransformMode('rotate')}><Rotate3D size={16}/></button>
              <button className={transformMode === 'scale' ? 'tool-active' : ''} title="Dimensionar peça" onClick={() => setTransformMode('scale')}><Box size={16}/></button>
              <button className={showGrid ? 'tool-active' : ''} title="Mostrar/ocultar grade" onClick={() => setShowGrid(v => !v)}><Grid3X3 size={16}/></button>
              <span className="scale-chip">GRADE · 1 m</span>
            </div>
          </div>
          <Canvas shadows camera={{ position: [7, 5.4, 8], fov: 43 }} dpr={[1, 1.8]}>
            <Scene pieces={pieces} selectedId={selectedId} setSelectedId={setSelectedId} showGrid={showGrid} transformMode={transformMode} onTransformEnd={commitTransform}/>
          </Canvas>
          <div className="viewport-hint"><MousePointer2 size={14}/> Selecione uma peça para editar · Arraste o fundo para orbitar</div>
          <div className="viewport-coordinates"><span>X / LARGURA</span><span>Y / ALTURA</span><span>Z / PROFUNDIDADE</span></div>
        </section>

        <aside className="right-panel">
          <div className="panel-heading"><span>PROPRIEDADES</span><Settings2 size={16}/></div>
          {selected ? (
            <>
              <div className="selected-heading">
                <span className={`selected-icon ${selected.material}`}>{selected.material === 'bamboo' ? <TreePine size={17}/> : <Box size={17}/>}</span>
                <div><b>{selected.name}</b><small>{materialInfo[selected.material]?.label || 'Material'}</small></div>
                <button className="small-icon" onClick={duplicateSelected} title="Duplicar"><Copy size={15}/></button>
                <button className="small-icon danger" onClick={removeSelected} title="Excluir"><Trash2 size={15}/></button>
              </div>
              <div className="property-group">
                <div className="section-label">DIMENSÕES</div>
                <Field label="Comprimento (m)" value={selected.length} min={0.01} step={0.05} onChange={v => updateSelected('length', Math.max(0.01, v))}/>
                <Field label="Diâmetro (m)" value={selected.diameter} min={0.005} step={0.01} onChange={v => updateSelected('diameter', Math.max(0.005, v))}/>
              </div>
              <div className="property-group">
                <div className="section-label">POSIÇÃO (m)</div>
                <div className="triple-fields">
                  {['X','Y','Z'].map((axis, i) => <Field key={axis} label={axis} value={selected.position[i]} step={0.1} onChange={v => updateSelected('position', selected.position.map((n,j) => i === j ? v : n))}/>)}
                </div>
              </div>
              <div className="property-group">
                <div className="section-label">ROTAÇÃO (GRAUS)</div>
                <div className="triple-fields">
                  {['X','Y','Z'].map((axis, i) => <Field key={axis} label={axis} value={THREE.MathUtils.radToDeg(selected.rotation[i])} step={5} onChange={v => updateSelected('rotation', selected.rotation.map((n,j) => i === j ? THREE.MathUtils.degToRad(v) : n))}/>)}
                </div>
              </div>
              <div className="property-group">
                <div className="section-label">IDENTIFICAÇÃO</div>
                <label className="field"><span>Nome da peça</span><input value={selected.name} onChange={e => updateSelected('name', e.target.value)}/></label>
                <label className="field"><span>Material</span><select value={selected.material} onChange={e => updateSelected('material', e.target.value)}>{Object.entries(materialInfo).map(([key, info]) => <option key={key} value={key}>{info.label}</option>)}</select></label>
              </div>
            </>
          ) : (
            <div className="empty-selection"><MousePointer2 size={24}/><b>Nenhuma peça selecionada</b><span>Adicione um material ou selecione uma peça na cena 3D.</span></div>
          )}
          <div className="right-footer">
            <div><span>PEÇAS NO PROJETO</span><b>{pieces.length}</b></div>
            <div><span>COMPRIMENTO TOTAL</span><b>{totalLength.toFixed(2)} m</b></div>
          </div>
        </aside>
      </div>
      <footer className="statusbar"><span>{notice}</span><span>{savedAt ? `Último salvamento: ${savedAt}` : 'Alterações ainda não salvas'}</span><span>PORTALCRAFT v0.1.0</span></footer>
    </main>
  )
}