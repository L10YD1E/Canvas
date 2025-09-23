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
  functionConfig?: FunctionConfig; // Optional, only used by Lookup states
}

export type TransitionType = 'Always' | 'Otherwise' | 'Conditional';

export type ConditionalOperator = 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'greater_equal' | 'less_equal' | 'contains' | 'not_contains' | 'is_empty' | 'is_not_empty';

export interface ConditionalExpression {
  id: string;
  leftOperand: string; // Property or session variable reference
  operator: ConditionalOperator;
  rightOperand: string; // Value or another property/session variable reference
}

export interface Transition {
  id: string;
  label: string;
  type: TransitionType;
  targetNodeId?: string; // undefined if not connected yet
  condition?: ConditionalExpression; // Only used when type is 'Conditional'
}

export type ConditionType = 'Always' | 'Never' | 'Conditional';

export interface ConditionExpression {
  type: ConditionType;
  conditionalExpression?: ConditionalExpression; // Only used when type is 'Conditional'
}

export interface ManagementInfoRow {
  id: string;
  condition: string | ConditionExpression; // Support both legacy string and new conditional format
  event: string; // max 10 characters
  eventData: string;
}

export interface PromptRow {
  id: string;
  promptGroup: PromptGroup;
  condition: string | ConditionExpression; // Support both legacy string and new conditional format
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

export type PropertyType = 'Integer' | 'String' | 'Boolean' | 'Map' | 'Object';

// Session Variable Types
export type SessionVariableType = 'String' | 'Boolean' | 'Integer' | 'Float' | 'Map' | 'Object';
export type SessionScope = 'Local' | 'Global';

export interface SessionVariable {
  id: string;
  name: string;
  type: SessionVariableType;
  scope: SessionScope;
  value: string; // Serialized representation
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

// Storage Interface for Session Variables
export interface SessionStorage {
  get(key: string, scope: SessionScope): Promise<string | null>;
  set(key: string, value: string, scope: SessionScope): Promise<void>;
  delete(key: string, scope: SessionScope): Promise<void>;
  list(scope: SessionScope): Promise<SessionVariable[]>;
}

// Validation Structure for Session Variables
export interface SessionVariableValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
}

export interface SessionVariableValidationContext {
  existingVariables: SessionVariable[];
  allowedTypes: SessionVariableType[];
  allowedScopes: SessionScope[];
}

// Function Configuration Types
export interface FunctionPayloadParameter {
  id: string;
  name: string; // Parameter name for the function payload
  variableReference: string; // Reference to session variable or flow property
  variableType: 'sessionVariable' | 'flowProperty';
}

export interface FunctionConfig {
  functionName: string;
  payloadParameters: FunctionPayloadParameter[];
}

// Validation Types for Function Configuration
export interface FunctionConfigValidationResult {
  isValid: boolean;
  errors: string[];
  warnings?: string[];
}

export interface FunctionConfigValidationContext {
  existingSessionVariables: SessionVariable[];
  existingFlowProperties: FlowProperty[];
}

export interface FlowData {
  id: string;
  name: string;
  nodes: Node[];
  edges: Edge[];
  flowProperties: FlowProperty[];
  sessionVariables?: SessionVariable[]; // Optional for backward compatibility
}