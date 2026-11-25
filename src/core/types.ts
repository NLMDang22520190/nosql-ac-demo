export type DbKind = 'key-value' | 'wide-column' | 'document' | 'graph'
export type TreeKind = Exclude<DbKind, 'graph'>
export type Action = 'read' | 'write' | 'delete' | '*'
export type JsonPath = (string | number)[]

export interface TNode {
  id: string
  label: string
  level: number
  levelName: string
  parentId: string | null
  children: string[]
  jsonPath: JsonPath
  isValue: boolean
}

export interface BuildStep {
  nodeId: string
  marker: string
  jsonPath: JsonPath
  text: string
}

export interface TreeModel {
  kind: TreeKind
  rootId: string
  nodes: Record<string, TNode>
  order: string[]
  maxLevel: number
  warnings: string[]
  steps: BuildStep[]
}

export interface GNode { id: string; type?: string; label?: string }
export interface GEdge { from: string; to: string; label: string; action?: 'read' | 'write' | 'delete' }
export interface GraphModel {
  nodes: GNode[]
  edges: GEdge[]
  steps: BuildStep[]
}

/** Tuple of the paper (section 3.2.2), simplified: node ids instead of free attributes. */
export interface Rule {
  id: string
  subjectAttrs: string[]
  subjectLeaf?: string
  objectAttrs: string[]
  objectLeaf?: string
  actions: Action[]
  /** Tuple của bài chỉ có quyền được cấp (3.2.2, Fig. 10), nên chỉ có 'allow'. */
  permission: 'allow'
  /** Tên database (tuple của cây). Bỏ trống thì khớp mọi database (graph không có phần tử này). */
  database?: string
  note?: string
}

export interface Match {
  ruleId: string
  permission: 'allow'
  subjectVia: string[]
  objectVia: string[]
  subjectPath: string[][]
  objectPath: string[][]
}

export interface Decision {
  allowed: boolean
  outcome: 'allow' | 'not-granted'
  matched: Match[]
  trace: string[]
  subjectChain: string[]
  objectChain: string[]
}

/** closure(id): every node reachable "upward" from id (itself included) with the path to it. */
export interface Space {
  closure(id: string): Map<string, string[]>
  label(id: string): string
  /** Id nút gốc (tên database) của cây; graph không có. */
  rootId?: string
}

export interface Meta {
  subjectRoots: string[]
  objectRoots: string[]
}
