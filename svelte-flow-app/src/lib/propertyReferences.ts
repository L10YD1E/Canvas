import type { Node, FlowProperty, ManagementInfoRow, PromptRow } from './types';

export interface PropertyReference {
	nodeId: string;
	nodeName?: string;
	location: 'condition' | 'event' | 'eventData' | 'prompt' | 'transition';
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
 * Finds all property references in a single node
 */
export function findPropertyReferencesInNode(node: Node, flowProperties: FlowProperty[]): PropertyReference[] {
	const references: PropertyReference[] = [];
	const propertyNameMap = new Map(flowProperties.map(p => [p.name, p.id]));

	// Check management info conditions, events, and event data
	node.managementInfo?.forEach((info: ManagementInfoRow) => {
		// Check condition field
		const conditionProps = extractPropertyNames(info.condition);
		conditionProps.forEach(propName => {
			if (propertyNameMap.has(propName)) {
				references.push({
					nodeId: node.id,
					nodeName: node.name,
					location: 'condition',
					field: 'condition',
					value: info.condition
				});
			}
		});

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
		const conditionProps = extractPropertyNames(prompt.condition);
		conditionProps.forEach(propName => {
			if (propertyNameMap.has(propName)) {
				references.push({
					nodeId: node.id,
					nodeName: node.name,
					location: 'condition',
					field: 'prompt.condition',
					value: prompt.condition
				});
			}
		});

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
	});

	return references;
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
			updatedNode.transitions = updatedNode.transitions.map(transition => ({
				...transition,
				label: replacePropertyNameInText(transition.label, oldPropertyName, newPropertyName)
			}));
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