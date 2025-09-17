import type { Node, FlowProperty, PropertyOverride, PropertyRow, PropertyValueRow, PropertyType, LegacyNode } from './types';

/**
 * Generates a unique ID for properties and overrides
 */
function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
}

/**
 * Gets the default value for a property type
 */
function getDefaultValueForType(type: PropertyType): string {
  switch (type) {
    case 'Integer':
      return '0';
    case 'Boolean':
      return 'false';
    case 'String':
    default:
      return '';
  }
}

/**
 * Validates a property value against its type
 */
function validatePropertyValue(value: string, type: PropertyType): boolean {
  switch (type) {
    case 'Integer':
      return !isNaN(parseInt(value)) && isFinite(parseInt(value));
    case 'Boolean':
      return value === 'true' || value === 'false';
    case 'String':
      return true; // Strings are always valid
    default:
      return false;
  }
}

/**
 * Migrates state-level properties to flow-level properties with state overrides
 */
export function migrateStatePropertiesToFlow(nodes: LegacyNode[]): {
  flowProperties: FlowProperty[];
  updatedNodes: Node[];
  migrationReport: {
    propertiesFound: number;
    propertiesMigrated: number;
    overridesCreated: number;
    validationErrors: string[];
  };
} {
  const propertyMap = new Map<string, FlowProperty>();
  const updatedNodes: Node[] = [];
  const validationErrors: string[] = [];
  let propertiesFound = 0;
  let overridesCreated = 0;

  // Phase 1: Collect all unique properties from all nodes
  nodes.forEach((node, nodeIndex) => {
    if (node.properties && Array.isArray(node.properties)) {
      node.properties.forEach((prop: PropertyRow) => {
        propertiesFound++;
        
        if (!prop.name || !prop.name.trim()) {
          validationErrors.push(`Node ${nodeIndex + 1}: Property with empty name found and skipped`);
          return;
        }

        const propertyName = prop.name.trim();
        
        if (!propertyMap.has(propertyName)) {
          // Create new flow-level property
          const flowProperty: FlowProperty = {
            id: generateId(),
            name: propertyName,
            type: prop.type || 'String',
            defaultValue: getDefaultValueForType(prop.type || 'String'),
            description: `Migrated from state-level property`
          };
          propertyMap.set(propertyName, flowProperty);
        } else {
          // Property already exists, check for type conflicts
          const existingProperty = propertyMap.get(propertyName)!;
          if (existingProperty.type !== prop.type) {
            validationErrors.push(
              `Property "${propertyName}" has conflicting types: ${existingProperty.type} vs ${prop.type}. Using ${existingProperty.type}.`
            );
          }
        }
      });
    }
  });

  // Phase 2: Process property values and create overrides
  nodes.forEach((node, nodeIndex) => {
    const propertyOverrides: PropertyOverride[] = [];

    if (node.propertyValues && Array.isArray(node.propertyValues)) {
      node.propertyValues.forEach((propValue: PropertyValueRow) => {
        if (!propValue.propertyName || !propValue.propertyName.trim()) {
          validationErrors.push(`Node ${nodeIndex + 1}: Property value with empty property name found and skipped`);
          return;
        }

        const propertyName = propValue.propertyName.trim();
        const flowProperty = propertyMap.get(propertyName);

        if (!flowProperty) {
          validationErrors.push(
            `Node ${nodeIndex + 1}: Property value for "${propertyName}" found but no corresponding property definition. Skipped.`
          );
          return;
        }

        // Validate the property value
        if (!validatePropertyValue(propValue.value, flowProperty.type)) {
          validationErrors.push(
            `Node ${nodeIndex + 1}: Invalid value "${propValue.value}" for ${flowProperty.type} property "${propertyName}". Using default value.`
          );
          // Don't create override for invalid values - use default instead
          return;
        }

        // Only create override if value differs from default
        if (propValue.value !== flowProperty.defaultValue) {
          const override: PropertyOverride = {
            id: generateId(),
            propertyId: flowProperty.id,
            value: propValue.value,
            isOverridden: true
          };
          propertyOverrides.push(override);
          overridesCreated++;
        }
      });
    }

    // Create updated node without legacy properties
    const updatedNode: Node = {
      ...node,
      propertyOverrides,
      // Remove legacy properties
      properties: undefined,
      propertyValues: undefined
    };

    updatedNodes.push(updatedNode);
  });

  return {
    flowProperties: Array.from(propertyMap.values()),
    updatedNodes,
    migrationReport: {
      propertiesFound,
      propertiesMigrated: propertyMap.size,
      overridesCreated,
      validationErrors
    }
  };
}

/**
 * Checks if a flow needs migration (has legacy property structure)
 */
export function needsMigration(nodes: LegacyNode[]): boolean {
  return nodes.some(node => 
    (node.properties && node.properties.length > 0) ||
    (node.propertyValues && node.propertyValues.length > 0)
  );
}

/**
 * Validates migrated data for integrity
 */
export function validateMigratedData(
  flowProperties: FlowProperty[],
  nodes: Node[]
): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  // Check for duplicate property names
  const propertyNames = new Set<string>();
  flowProperties.forEach((prop, index) => {
    if (!prop.name || !prop.name.trim()) {
      errors.push(`Flow property ${index + 1}: Empty property name`);
      return;
    }

    const name = prop.name.trim();
    if (propertyNames.has(name)) {
      errors.push(`Duplicate property name: "${name}"`);
    } else {
      propertyNames.add(name);
    }

    // Validate property ID
    if (!prop.id) {
      errors.push(`Property "${name}": Missing ID`);
    }

    // Validate property type
    if (!['Integer', 'String', 'Boolean'].includes(prop.type)) {
      errors.push(`Property "${name}": Invalid type "${prop.type}"`);
    }

    // Validate default value
    if (!validatePropertyValue(prop.defaultValue, prop.type)) {
      errors.push(`Property "${name}": Invalid default value "${prop.defaultValue}" for type ${prop.type}`);
    }
  });

  // Check property overrides
  const propertyIdMap = new Map(flowProperties.map(p => [p.id, p]));
  
  nodes.forEach((node, nodeIndex) => {
    if (node.propertyOverrides) {
      node.propertyOverrides.forEach((override, overrideIndex) => {
        if (!override.id) {
          errors.push(`Node ${nodeIndex + 1}, override ${overrideIndex + 1}: Missing override ID`);
        }

        if (!override.propertyId) {
          errors.push(`Node ${nodeIndex + 1}, override ${overrideIndex + 1}: Missing property ID reference`);
          return;
        }

        const referencedProperty = propertyIdMap.get(override.propertyId);
        if (!referencedProperty) {
          errors.push(`Node ${nodeIndex + 1}, override ${overrideIndex + 1}: References non-existent property ID "${override.propertyId}"`);
          return;
        }

        // Validate override value
        if (!validatePropertyValue(override.value, referencedProperty.type)) {
          errors.push(`Node ${nodeIndex + 1}, override ${overrideIndex + 1}: Invalid value "${override.value}" for ${referencedProperty.type} property "${referencedProperty.name}"`);
        }
      });
    }

    // Check for legacy properties that should have been removed
    if (node.properties && node.properties.length > 0) {
      errors.push(`Node ${nodeIndex + 1}: Still contains legacy properties array`);
    }
    if (node.propertyValues && node.propertyValues.length > 0) {
      errors.push(`Node ${nodeIndex + 1}: Still contains legacy propertyValues array`);
    }
  });

  return {
    isValid: errors.length === 0,
    errors
  };
}