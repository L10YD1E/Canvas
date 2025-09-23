import type { Node, FlowProperty, ManagementInfoRow, PromptRow, SessionVariable, ConditionExpression } from './types';

export interface PropertyReference {
	nodeId: string;
	nodeName?: string;
	location: 'condition' | 'event' | 'eventData' | 'prompt' | 'transition' | 'transition_condition';
	field: string;
	value: string;
	lineNumber?: number;
}

export interface PropertyUsage {
	propertyId: string;
	propertyName: string;
	references: PropertyReference[];
	totalCount: number;
}

export interface SessionVariableReference {
	nodeId: string;
	nodeName?: string;
	location: 'condition' | 'event' | 'eventData' | 'prompt' | 'transition' | 'transition_condition';
	field: string;
	value: string;
	lineNumber?: number;
}

export interface SessionVariableUsage {
	sessionVariableId: string;
	sessionVariableName: string;
	references: SessionVariableReference[];
	totalCount: number;
}

/**
 * Regular expression to match property references in text
 * Matches patterns like: ${propertyName}, {propertyName}, [propertyName], propertyName
 */
const PROPERTY_REFERENCE_PATTERNS = [
	/\$\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g,  // ${propertyName}
	/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g,    // {propertyName}
	/\[([a-zA-Z_][a-zA-Z0-9_]*)\]/g,    // [propertyName]
	/\b([a-zA-Z_][a-zA-Z0-9_]*)\b/g     // propertyName (word boundary)
];

/**
 * Regular expression to match session variable references in text
 * Matches patterns like: ${session.variableName}, {session.variableName}, [session.variableName]
 */
const SESSION_VARIABLE_REFERENCE_PATTERNS = [
	/\$\{session\.([a-zA-Z_][a-zA-Z0-9_]*)\}/g,  // ${session.variableName}
	/\{session\.([a-zA-Z_][a-zA-Z0-9_]*)\}/g,    // {session.variableName}
	/\[session\.([a-zA-Z_][a-zA-Z0-9_]*)\]/g,    // [session.variableName]
	/\bsession\.([a-zA-Z_][a-zA-Z0-9_]*)\b/g     // session.variableName (word boundary)
];

/**
 * Extracts property names from a text string using various patterns
 */
export function extractPropertyNames(text: string): string[] {
	if (!text || typeof text !== 'string') {
		return [];
	}

	const propertyNames = new Set<string>();

	PROPERTY_REFERENCE_PATTERNS.forEach(pattern => {
		const matches = text.matchAll(pattern);
		for (const match of matches) {
			if (match[1]) {
				propertyNames.add(match[1]);
			}
		}
	});

	return Array.from(propertyNames);
}

/**
 * Extracts session variable names from a text string using various patterns
 */
export function extractSessionVariableNames(text: string): string[] {
	if (!text || typeof text !== 'string') {
		return [];
	}

	const sessionVariableNames = new Set<string>();

	SESSION_VARIABLE_REFERENCE_PATTERNS.forEach(pattern => {
		const matches = text.matchAll(pattern);
		for (const match of matches) {
			if (match[1]) {
				sessionVariableNames.add(match[1]);
			}
		}
	});

	return Array.from(sessionVariableNames);
}

/**
 * Extracts session variable references from a condition (string or ConditionExpression)
 */
function extractSessionVariableReferencesFromCondition(
	condition: string | ConditionExpression,
	nodeId: string,
	nodeName: string | undefined,
	fieldPrefix: string,
	sessionVariableNameMap: Map<string, string>
): SessionVariableReference[] {
	const references: SessionVariableReference[] = [];

	if (typeof condition === 'string') {
		// Legacy string condition
		const sessionVars = extractSessionVariableNames(condition);
		sessionVars.forEach(sessionVarName => {
			if (sessionVariableNameMap.has(sessionVarName)) {
				references.push({
					nodeId,
					nodeName,
					location: 'condition',
					field: fieldPrefix,
					value: condition
				});
			}
		});
	} else if (condition.type === 'Conditional' && condition.conditionalExpression) {
		// New conditional expression format
		const expr = condition.conditionalExpression;
		
		// Check left operand
		const leftOperandSessionVars = extractSessionVariableNames(expr.leftOperand);
		leftOperandSessionVars.forEach(sessionVarName => {
			if (sessionVariableNameMap.has(sessionVarName)) {
				references.push({
					nodeId,
					nodeName,
					location: 'condition',
					field: `${fieldPrefix}.leftOperand`,
					value: expr.leftOperand
				});
			}
		});

		// Check right operand
		const rightOperandSessionVars = extractSessionVariableNames(expr.rightOperand);
		rightOperandSessionVars.forEach(sessionVarName => {
			if (sessionVariableNameMap.has(sessionVarName)) {
				references.push({
					nodeId,
					nodeName,
					location: 'condition',
					field: `${fieldPrefix}.rightOperand`,
					value: expr.rightOperand
				});
			}
		});
	}

	return references;
}

/**
 * Extracts property references from a condition (string or ConditionExpression)
 */
function extractPropertyReferencesFromCondition(
	condition: string | ConditionExpression,
	nodeId: string,
	nodeName: string | undefined,
	fieldPrefix: string,
	propertyNameMap: Map<string, string>
): PropertyReference[] {
	const references: PropertyReference[] = [];

	if (typeof condition === 'string') {
		// Legacy string condition
		const props = extractPropertyNames(condition);
		props.forEach(propName => {
			if (propertyNameMap.has(propName)) {
				references.push({
					nodeId,
					nodeName,
					location: 'condition',
					field: fieldPrefix,
					value: condition
				});
			}
		});
	} else if (condition.type === 'Conditional' && condition.conditionalExpression) {
		// New conditional expression format
		const expr = condition.conditionalExpression;
		
		// Check left operand
		const leftOperandProps = extractPropertyNames(expr.leftOperand);
		leftOperandProps.forEach(propName => {
			if (propertyNameMap.has(propName)) {
				references.push({
					nodeId,
					nodeName,
					location: 'condition',
					field: `${fieldPrefix}.leftOperand`,
					value: expr.leftOperand
				});
			}
		});

		// Check right operand
		const rightOperandProps = extractPropertyNames(expr.rightOperand);
		rightOperandProps.forEach(propName => {
			if (propertyNameMap.has(propName)) {
				references.push({
					nodeId,
					nodeName,
					location: 'condition',
					field: `${fieldPrefix}.rightOperand`,
					value: expr.rightOperand
				});
			}
		});
	}

	return references;
}

/**
 * Finds all session variable references in a single node
 */
export function findSessionVariableReferencesInNode(node: Node, sessionVariables: SessionVariable[]): SessionVariableReference[] {
	const references: SessionVariableReference[] = [];
	const sessionVariableNameMap = new Map(sessionVariables.map(sv => [sv.name, sv.id]));

	// Check management info conditions, events, and event data
	node.managementInfo?.forEach((info: ManagementInfoRow) => {
		// Check condition field
		const conditionRefs = extractSessionVariableReferencesFromCondition(
			info.condition,
			node.id,
			node.name,
			'condition',
			sessionVariableNameMap
		);
		references.push(...conditionRefs);

		// Check event field
		const eventSessionVars = extractSessionVariableNames(info.event);
		eventSessionVars.forEach(sessionVarName => {
			if (sessionVariableNameMap.has(sessionVarName)) {
				references.push({
					nodeId: node.id,
					nodeName: node.name,
					location: 'event',
					field: 'event',
					value: info.event
				});
			}
		});

		// Check eventData field
		const eventDataSessionVars = extractSessionVariableNames(info.eventData);
		eventDataSessionVars.forEach(sessionVarName => {
			if (sessionVariableNameMap.has(sessionVarName)) {
				references.push({
					nodeId: node.id,
					nodeName: node.name,
					location: 'eventData',
					field: 'eventData',
					value: info.eventData
				});
			}
		});
	});

	// Check prompt conditions and prompts
	node.prompts?.forEach((prompt: PromptRow) => {
		// Check condition field
		const conditionRefs = extractSessionVariableReferencesFromCondition(
			prompt.condition,
			node.id,
			node.name,
			'prompt.condition',
			sessionVariableNameMap
		);
		references.push(...conditionRefs);

		// Check prompt field
		const promptSessionVars = extractSessionVariableNames(prompt.prompt);
		promptSessionVars.forEach(sessionVarName => {
			if (sessionVariableNameMap.has(sessionVarName)) {
				references.push({
					nodeId: node.id,
					nodeName: node.name,
					location: 'prompt',
					field: 'prompt.prompt',
					value: prompt.prompt
				});
			}
		});
	});

	// Check transition labels
	node.transitions?.forEach((transition) => {
		const transitionSessionVars = extractSessionVariableNames(transition.label);
		transitionSessionVars.forEach(sessionVarName => {
			if (sessionVariableNameMap.has(sessionVarName)) {
				references.push({
					nodeId: node.id,
					nodeName: node.name,
					location: 'transition',
					field: 'transition.label',
					value: transition.label
				});
			}
		});

		// Check conditional transition conditions
		if (transition.type === 'Conditional' && transition.condition) {
			// Check left operand
			const leftOperandSessionVars = extractSessionVariableNames(transition.condition.leftOperand);
			leftOperandSessionVars.forEach(sessionVarName => {
				if (sessionVariableNameMap.has(sessionVarName)) {
					references.push({
						nodeId: node.id,
						nodeName: node.name,
						location: 'transition_condition',
						field: 'condition.leftOperand',
						value: transition.condition!.leftOperand
					});
				}
			});

			// Check right operand
			const rightOperandSessionVars = extractSessionVariableNames(transition.condition.rightOperand);
			rightOperandSessionVars.forEach(sessionVarName => {
				if (sessionVariableNameMap.has(sessionVarName)) {
					references.push({
						nodeId: node.id,
						nodeName: node.name,
						location: 'transition_condition',
						field: 'condition.rightOperand',
						value: transition.condition!.rightOperand
					});
				}
			});
		}
	});

	return references;
}

/**
 * Finds all property references in a single node
 */
export function findPropertyReferencesInNode(node: Node, flowProperties: FlowProperty[]): PropertyReference[] {
	const references: PropertyReference[] = [];
	const propertyNameMap = new Map(flowProperties.map(p => [p.name, p.id]));

	// Check management info conditions, events, and event data
	node.managementInfo?.forEach((info: ManagementInfoRow) => {
		// Check condition field
		const conditionRefs = extractPropertyReferencesFromCondition(
			info.condition,
			node.id,
			node.name,
			'condition',
			propertyNameMap
		);
		references.push(...conditionRefs);

		// Check event field
		const eventProps = extractPropertyNames(info.event);
		eventProps.forEach(propName => {
			if (propertyNameMap.has(propName)) {
				references.push({
					nodeId: node.id,
					nodeName: node.name,
					location: 'event',
					field: 'event',
					value: info.event
				});
			}
		});

		// Check eventData field
		const eventDataProps = extractPropertyNames(info.eventData);
		eventDataProps.forEach(propName => {
			if (propertyNameMap.has(propName)) {
				references.push({
					nodeId: node.id,
					nodeName: node.name,
					location: 'eventData',
					field: 'eventData',
					value: info.eventData
				});
			}
		});
	});

	// Check prompt conditions and prompts
	node.prompts?.forEach((prompt: PromptRow) => {
		// Check condition field
		const conditionRefs = extractPropertyReferencesFromCondition(
			prompt.condition,
			node.id,
			node.name,
			'prompt.condition',
			propertyNameMap
		);
		references.push(...conditionRefs);

		// Check prompt field
		const promptProps = extractPropertyNames(prompt.prompt);
		promptProps.forEach(propName => {
			if (propertyNameMap.has(propName)) {
				references.push({
					nodeId: node.id,
					nodeName: node.name,
					location: 'prompt',
					field: 'prompt.prompt',
					value: prompt.prompt
				});
			}
		});
	});

	// Check transition labels
	node.transitions?.forEach((transition) => {
		const transitionProps = extractPropertyNames(transition.label);
		transitionProps.forEach(propName => {
			if (propertyNameMap.has(propName)) {
				references.push({
					nodeId: node.id,
					nodeName: node.name,
					location: 'transition',
					field: 'transition.label',
					value: transition.label
				});
			}
		});

		// Check conditional transition conditions
		if (transition.type === 'Conditional' && transition.condition) {
			// Check left operand
			const leftOperandProps = extractPropertyNames(transition.condition.leftOperand);
			leftOperandProps.forEach(propName => {
				if (propertyNameMap.has(propName)) {
					references.push({
						nodeId: node.id,
						nodeName: node.name,
						location: 'transition_condition',
						field: 'condition.leftOperand',
						value: transition.condition!.leftOperand
					});
				}
			});

			// Check right operand
			const rightOperandProps = extractPropertyNames(transition.condition.rightOperand);
			rightOperandProps.forEach(propName => {
				if (propertyNameMap.has(propName)) {
					references.push({
						nodeId: node.id,
						nodeName: node.name,
						location: 'transition_condition',
						field: 'condition.rightOperand',
						value: transition.condition!.rightOperand
					});
				}
			});
		}
	});

	return references;
}

/**
 * Finds all session variable references across all nodes in the flow
 */
export function findAllSessionVariableReferences(nodes: Node[], sessionVariables: SessionVariable[]): SessionVariableUsage[] {
	const usageMap = new Map<string, SessionVariableUsage>();

	// Initialize usage map
	sessionVariables.forEach(sessionVariable => {
		usageMap.set(sessionVariable.id, {
			sessionVariableId: sessionVariable.id,
			sessionVariableName: sessionVariable.name,
			references: [],
			totalCount: 0
		});
	});

	// Find references in each node
	nodes.forEach(node => {
		const nodeReferences = findSessionVariableReferencesInNode(node, sessionVariables);
		
		nodeReferences.forEach(reference => {
			const sessionVariableNames = extractSessionVariableNames(reference.value);
			sessionVariableNames.forEach(sessionVarName => {
				const sessionVariable = sessionVariables.find(sv => sv.name === sessionVarName);
				
				if (sessionVariable && usageMap.has(sessionVariable.id)) {
					const usage = usageMap.get(sessionVariable.id)!;
					usage.references.push(reference);
					usage.totalCount++;
				}
			});
		});
	});

	return Array.from(usageMap.values());
}

/**
 * Finds all property references across all nodes in the flow
 */
export function findAllPropertyReferences(nodes: Node[], flowProperties: FlowProperty[]): PropertyUsage[] {
	const usageMap = new Map<string, PropertyUsage>();

	// Initialize usage map
	flowProperties.forEach(property => {
		usageMap.set(property.id, {
			propertyId: property.id,
			propertyName: property.name,
			references: [],
			totalCount: 0
		});
	});

	// Find references in each node
	nodes.forEach(node => {
		const nodeReferences = findPropertyReferencesInNode(node, flowProperties);
		
		nodeReferences.forEach(reference => {
			const propertyName = extractPropertyNames(reference.value)[0]; // Get the first property name found
			const property = flowProperties.find(p => p.name === propertyName);
			
			if (property && usageMap.has(property.id)) {
				const usage = usageMap.get(property.id)!;
				usage.references.push(reference);
				usage.totalCount++;
			}
		});
	});

	// Also count property overrides as references
	nodes.forEach(node => {
		node.propertyOverrides?.forEach(override => {
			if (override.isOverridden && usageMap.has(override.propertyId)) {
				const usage = usageMap.get(override.propertyId)!;
				const property = flowProperties.find(p => p.id === override.propertyId);
				
				if (property) {
					usage.references.push({
						nodeId: node.id,
						nodeName: node.name,
						location: 'condition', // Using 'condition' as a generic location for overrides
						field: 'propertyOverride',
						value: `Override: ${override.value}`
					});
					usage.totalCount++;
				}
			}
		});
	});

	return Array.from(usageMap.values());
}

/**
 * Gets the reference count for a specific property
 */
export function getPropertyReferenceCount(propertyId: string, nodes: Node[], flowProperties: FlowProperty[]): number {
	const usage = findAllPropertyReferences(nodes, flowProperties);
	const propertyUsage = usage.find(u => u.propertyId === propertyId);
	return propertyUsage ? propertyUsage.totalCount : 0;
}

/**
 * Updates property references when a property is renamed
 */
export function updatePropertyReferences(
	nodes: Node[],
	oldPropertyName: string,
	newPropertyName: string
): Node[] {
	return nodes.map(node => {
		const updatedNode = { ...node };

		// Update management info
		if (updatedNode.managementInfo) {
			updatedNode.managementInfo = updatedNode.managementInfo.map(info => ({
				...info,
				condition: replacePropertyNameInText(info.condition, oldPropertyName, newPropertyName),
				event: replacePropertyNameInText(info.event, oldPropertyName, newPropertyName),
				eventData: replacePropertyNameInText(info.eventData, oldPropertyName, newPropertyName)
			}));
		}

		// Update prompts
		if (updatedNode.prompts) {
			updatedNode.prompts = updatedNode.prompts.map(prompt => ({
				...prompt,
				condition: replacePropertyNameInText(prompt.condition, oldPropertyName, newPropertyName),
				prompt: replacePropertyNameInText(prompt.prompt, oldPropertyName, newPropertyName)
			}));
		}

		// Update transitions
		if (updatedNode.transitions) {
			updatedNode.transitions = updatedNode.transitions.map(transition => {
				const updatedTransition = {
					...transition,
					label: replacePropertyNameInText(transition.label, oldPropertyName, newPropertyName)
				};

				// Update conditional transition conditions
				if (transition.type === 'Conditional' && transition.condition) {
					updatedTransition.condition = {
						...transition.condition,
						leftOperand: replacePropertyNameInText(transition.condition.leftOperand, oldPropertyName, newPropertyName),
						rightOperand: replacePropertyNameInText(transition.condition.rightOperand, oldPropertyName, newPropertyName)
					};
				}

				return updatedTransition;
			});
		}

		return updatedNode;
	});
}

/**
 * Replaces property name references in a text string
 */
export function replacePropertyNameInText(
	text: string,
	oldPropertyName: string,
	newPropertyName: string
): string {
	if (!text || typeof text !== 'string') {
		return text;
	}

	let updatedText = text;

	// Replace each pattern type
	PROPERTY_REFERENCE_PATTERNS.forEach(pattern => {
		updatedText = updatedText.replace(pattern, (match, propName) => {
			if (propName === oldPropertyName) {
				// Preserve the original pattern format
				if (match.startsWith('${') && match.endsWith('}')) {
					return `\${${newPropertyName}}`;
				} else if (match.startsWith('{') && match.endsWith('}')) {
					return `{${newPropertyName}}`;
				} else if (match.startsWith('[') && match.endsWith(']')) {
					return `[${newPropertyName}]`;
				} else {
					return newPropertyName;
				}
			}
			return match;
		});
	});

	return updatedText;
}

/**
 * Validates that property references are valid
 */
export function validatePropertyReferences(
	nodes: Node[],
	flowProperties: FlowProperty[]
): { isValid: boolean; errors: string[] } {
	const errors: string[] = [];
	const propertyNames = new Set(flowProperties.map(p => p.name));

	nodes.forEach(node => {
		const references = findPropertyReferencesInNode(node, flowProperties);
		
		references.forEach(reference => {
			const referencedProps = extractPropertyNames(reference.value);
			referencedProps.forEach(propName => {
				if (!propertyNames.has(propName)) {
					errors.push(
						`Node "${node.name || node.id}" references undefined property "${propName}" in ${reference.field}`
					);
				}
			});
		});
	});

	return {
		isValid: errors.length === 0,
		errors
	};
}

/**
 * Gets detailed information about where a property is used
 */
export function getPropertyUsageDetails(
	propertyId: string,
	nodes: Node[],
	flowProperties: FlowProperty[]
): PropertyUsage | null {
	const usage = findAllPropertyReferences(nodes, flowProperties);
	return usage.find(u => u.propertyId === propertyId) || null;
}

/**
 * Checks if a property can be safely deleted
 */
export function canDeleteProperty(
	propertyId: string,
	nodes: Node[],
	flowProperties: FlowProperty[]
): { canDelete: boolean; reason?: string; referenceCount: number } {
	const referenceCount = getPropertyReferenceCount(propertyId, nodes, flowProperties);
	
	if (referenceCount > 0) {
		return {
			canDelete: false,
			reason: `Property is referenced in ${referenceCount} location(s)`,
			referenceCount
		};
	}

	return {
		canDelete: true,
		referenceCount: 0
	};
}

/**
 * Gets the reference count for a specific session variable
 */
export function getSessionVariableReferenceCount(sessionVariableId: string, nodes: Node[], sessionVariables: SessionVariable[]): number {
	const usage = findAllSessionVariableReferences(nodes, sessionVariables);
	const sessionVariableUsage = usage.find(u => u.sessionVariableId === sessionVariableId);
	return sessionVariableUsage ? sessionVariableUsage.totalCount : 0;
}

/**
 * Gets detailed information about where a session variable is used
 */
export function getSessionVariableUsageDetails(
	sessionVariableId: string,
	nodes: Node[],
	sessionVariables: SessionVariable[]
): SessionVariableUsage | null {
	const usage = findAllSessionVariableReferences(nodes, sessionVariables);
	return usage.find(u => u.sessionVariableId === sessionVariableId) || null;
}

/**
 * Checks if a session variable can be safely deleted
 */
export function canDeleteSessionVariable(
	sessionVariableId: string,
	nodes: Node[],
	sessionVariables: SessionVariable[]
): { canDelete: boolean; reason?: string; referenceCount: number } {
	const referenceCount = getSessionVariableReferenceCount(sessionVariableId, nodes, sessionVariables);
	
	if (referenceCount > 0) {
		return {
			canDelete: false,
			reason: `Session variable is referenced in ${referenceCount} location(s)`,
			referenceCount
		};
	}

	return {
		canDelete: true,
		referenceCount: 0
	};
}

/**
 * Updates session variable references when a session variable is renamed
 */
export function updateSessionVariableReferences(
	nodes: Node[],
	oldSessionVariableName: string,
	newSessionVariableName: string
): Node[] {
	return nodes.map(node => {
		const updatedNode = { ...node };

		// Update management info
		if (updatedNode.managementInfo) {
			updatedNode.managementInfo = updatedNode.managementInfo.map(info => ({
				...info,
				condition: replaceSessionVariableNameInText(info.condition, oldSessionVariableName, newSessionVariableName),
				event: replaceSessionVariableNameInText(info.event, oldSessionVariableName, newSessionVariableName),
				eventData: replaceSessionVariableNameInText(info.eventData, oldSessionVariableName, newSessionVariableName)
			}));
		}

		// Update prompts
		if (updatedNode.prompts) {
			updatedNode.prompts = updatedNode.prompts.map(prompt => ({
				...prompt,
				condition: replaceSessionVariableNameInText(prompt.condition, oldSessionVariableName, newSessionVariableName),
				prompt: replaceSessionVariableNameInText(prompt.prompt, oldSessionVariableName, newSessionVariableName)
			}));
		}

		// Update transitions
		if (updatedNode.transitions) {
			updatedNode.transitions = updatedNode.transitions.map(transition => {
				const updatedTransition = {
					...transition,
					label: replaceSessionVariableNameInText(transition.label, oldSessionVariableName, newSessionVariableName)
				};

				// Update conditional transition conditions
				if (transition.type === 'Conditional' && transition.condition) {
					updatedTransition.condition = {
						...transition.condition,
						leftOperand: replaceSessionVariableNameInText(transition.condition.leftOperand, oldSessionVariableName, newSessionVariableName),
						rightOperand: replaceSessionVariableNameInText(transition.condition.rightOperand, oldSessionVariableName, newSessionVariableName)
					};
				}

				return updatedTransition;
			});
		}

		return updatedNode;
	});
}

/**
 * Replaces session variable name references in a text string
 */
export function replaceSessionVariableNameInText(
	text: string,
	oldSessionVariableName: string,
	newSessionVariableName: string
): string {
	if (!text || typeof text !== 'string') {
		return text;
	}

	let updatedText = text;

	// Replace each pattern type
	SESSION_VARIABLE_REFERENCE_PATTERNS.forEach(pattern => {
		updatedText = updatedText.replace(pattern, (match, sessionVarName) => {
			if (sessionVarName === oldSessionVariableName) {
				// Preserve the original pattern format
				if (match.startsWith('${session.') && match.endsWith('}')) {
					return `\${session.${newSessionVariableName}}`;
				} else if (match.startsWith('{session.') && match.endsWith('}')) {
					return `{session.${newSessionVariableName}}`;
				} else if (match.startsWith('[session.') && match.endsWith(']')) {
					return `[session.${newSessionVariableName}]`;
				} else {
					return `session.${newSessionVariableName}`;
				}
			}
			return match;
		});
	});

	return updatedText;
}

/**
 * Validates that session variable references are valid
 */
export function validateSessionVariableReferences(
	nodes: Node[],
	sessionVariables: SessionVariable[]
): { isValid: boolean; errors: string[] } {
	const errors: string[] = [];
	const sessionVariableNames = new Set(sessionVariables.map(sv => sv.name));

	nodes.forEach(node => {
		// Check all fields for session variable references, not just existing ones
		const fieldsToCheck = [
			...node.managementInfo?.map(info => [
				{ field: 'condition', value: info.condition },
				{ field: 'event', value: info.event },
				{ field: 'eventData', value: info.eventData }
			]).flat() || [],
			...node.prompts?.map(prompt => [
				{ field: 'prompt.condition', value: prompt.condition },
				{ field: 'prompt.prompt', value: prompt.prompt }
			]).flat() || [],
			...node.transitions?.map(transition => {
				const fields = [{ field: 'transition.label', value: transition.label }];
				
				// Add conditional transition condition fields
				if (transition.type === 'Conditional' && transition.condition) {
					fields.push(
						{ field: 'transition.condition.leftOperand', value: transition.condition.leftOperand },
						{ field: 'transition.condition.rightOperand', value: transition.condition.rightOperand }
					);
				}
				
				return fields;
			}).flat() || []
		];

		fieldsToCheck.forEach(({ field, value }) => {
			const referencedSessionVars = extractSessionVariableNames(value);
			referencedSessionVars.forEach(sessionVarName => {
				if (!sessionVariableNames.has(sessionVarName)) {
					errors.push(
						`Node "${node.name || node.id}" references undefined session variable "${sessionVarName}" in ${field}`
					);
				}
			});
		});
	});

	return {
		isValid: errors.length === 0,
		errors
	};
}