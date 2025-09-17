export type NodeType = 'ask' | 'play' | 'decision' | 'lookup' | 'step' | 'group' | 'endgroup';

export interface FlowProperty {
  id: string;
  name: string;
  type: PropertyType;
  defaultValue: string;
  description?: string;
}

export interface PropertyOverride {
  id: string;
  propertyId: string; // References FlowProperty.id
  value: string;
  isOverridden: boolean;
}

export interface Node {
  id: string;
  type: NodeType;
  name?: string; // Custom name for the state
  description?: string; // State description
  x: number;
  y: number;
  selected: boolean;
  transitions: Transition[];
  managementInfo: ManagementInfoRow[];
  prompts: PromptRow[];
  propertyOverrides: PropertyOverride[];
}

export interface Transition {
  id: string;
  label: string;
  targetNodeId?: string; // undefined if not connected yet
}

export interface ManagementInfoRow {
  id: string;
  condition: string;
  event: string; // max 10 characters
  eventData: string;
}

export interface PromptRow {
  id: string;
  promptGroup: PromptGroup;
  condition: string;
  prompt: string;
}

export type PromptGroup = 'Audio-Initial' | 'Audio-Cover' | 'Audio-NM1' | 'Audio-NM2' | 'Audio-NI1' | 'Audio-NI2' | 'Audio-Ack';

export interface Edge {
  id: string;
  from: string;
  to: string;
  transitionId: string; // links to the transition in the node
  waypoints?: Waypoint[]; // Optional waypoints for custom routing
  toAnchor?: 'top' | 'right' | 'bottom' | 'left' | 'center'; // Where edge connects to target node
}

export interface Waypoint {
  id: string;
  x: number;
  y: number;
}

// Legacy property interfaces (for migration support)
export interface PropertyRow {
  id: string;
  name: string;
  type: PropertyType;
}

export interface PropertyValueRow {
  id: string;
  propertyName: string;
  value: string; // Store as string, will be parsed based on property type
}

// Legacy node interface (for migration support)
export interface LegacyNode extends Omit<Node, 'propertyOverrides'> {
  properties?: PropertyRow[];
  propertyValues?: PropertyValueRow[];
  propertyOverrides?: PropertyOverride[];
}

export type PropertyType = 'Integer' | 'String' | 'Boolean';

export interface FlowData {
  id: string;
  name: string;
  nodes: Node[];
  edges: Edge[];
  flowProperties: FlowProperty[];
}