import type { Node, FlowProperty, PropertyOverride, PropertyRow, PropertyValueRow, PropertyType, LegacyNode, FlowData, SessionVariable } from './types';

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
    const { properties, propertyValues, ...nodeWithoutLegacy } = node as any;
    const updatedNode: Node = {
      ...nodeWithoutLegacy,
      propertyOverrides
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
 * Migrates flow data to ensure session variables field exists
 */
export function migrateFlowDataForSessionVariables(flowData: any): FlowData {
  // If sessionVariables field is missing, add it as empty array
  if (!flowData.sessionVariables) {
    return {
      ...flowData,
      sessionVariables: []
    };
  }

  // Ensure all session variables have required fields with proper dates
  const migratedSessionVariables = flowData.sessionVariables.map((variable: any) => ({
    ...variable,
    createdAt: variable.createdAt ? new Date(variable.createdAt) : new Date(),
    updatedAt: variable.updatedAt ? new Date(variable.updatedAt) : new Date()
  }));

  return {
    ...flowData,
    sessionVariables: migratedSessionVariables
  };
}

/**
 * Checks if flow data needs session variable migration
 */
export function needsSessionVariableMigration(flowData: any): boolean {
  return !flowData.sessionVariables || 
         (Array.isArray(flowData.sessionVariables) && 
          flowData.sessionVariables.some((variable: any) => 
            !variable.createdAt || !variable.updatedAt
          ));
}

/**
 * Migrates legacy session data patterns to current format
 */
export function migrateLegacySessionData(flowData: any): {
  sessionVariables: SessionVariable[];
  migrationReport: {
    legacyDataFound: boolean;
    variablesMigrated: number;
    validationErrors: string[];
  };
} {
  const validationErrors: string[] = [];
  let variablesMigrated = 0;
  let legacyDataFound = false;

  // Check for any legacy session data patterns that might exist
  // This is a placeholder for future legacy patterns that might be discovered
  const sessionVariables: SessionVariable[] = [];

  // If there are any legacy session data patterns in the future, handle them here
  // For now, we just ensure the structure is correct

  return {
    sessionVariables,
    migrationReport: {
      legacyDataFound,
      variablesMigrated,
      validationErrors
    }
  };
}

/**
 * Validates session variable data structure
 */
export function validateSessionVariableData(sessionVariables: SessionVariable[]): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const names = new Set<string>();

  sessionVariables.forEach((variable, index) => {
    // Check for required fields
    if (!variable.id) {
      errors.push(`Session variable ${index + 1}: Missing ID`);
    }

    if (!variable.name || variable.name.trim() === '') {
      errors.push(`Session variable ${index + 1}: Empty name`);
      return;
    }

    const name = variable.name.trim();
    if (names.has(name)) {
      errors.push(`Duplicate session variable name: "${name}"`);
    } else {
      names.add(name);
    }

    // Validate type
    const validTypes = ['String', 'Boolean', 'Integer', 'Float', 'Map', 'Object'];
    if (!validTypes.includes(variable.type)) {
      errors.push(`Session variable "${name}": Invalid type "${variable.type}"`);
    }

    // Validate scope
    const validScopes = ['Local', 'Global'];
    if (!validScopes.includes(variable.scope)) {
      errors.push(`Session variable "${name}": Invalid scope "${variable.scope}"`);
    }

    // Validate dates
    if (!variable.createdAt || !(variable.createdAt instanceof Date)) {
      errors.push(`Session variable "${name}": Invalid or missing createdAt date`);
    }

    if (!variable.updatedAt || !(variable.updatedAt instanceof Date)) {
      errors.push(`Session variable "${name}": Invalid or missing updatedAt date`);
    }

    // Validate value based on type
    if (variable.value !== undefined && variable.value !== null) {
      try {
        switch (variable.type) {
          case 'Integer':
            if (variable.value !== '' && (isNaN(parseInt(variable.value)) || !isFinite(parseInt(variable.value)))) {
              errors.push(`Session variable "${name}": Invalid integer value "${variable.value}"`);
            }
            break;
          case 'Float':
            if (variable.value !== '' && (isNaN(parseFloat(variable.value)) || !isFinite(parseFloat(variable.value)))) {
              errors.push(`Session variable "${name}": Invalid float value "${variable.value}"`);
            }
            break;
          case 'Boolean':
            if (variable.value !== '' && !['true', 'false'].includes(variable.value.toLowerCase())) {
              errors.push(`Session variable "${name}": Invalid boolean value "${variable.value}"`);
            }
            break;
          case 'Map':
          case 'Object':
            if (variable.value !== '') {
              try {
                const parsed = JSON.parse(variable.value);
                if (variable.type === 'Map' && (typeof parsed !== 'object' || Array.isArray(parsed))) {
                  errors.push(`Session variable "${name}": Map value must be an object`);
                }
              } catch {
                errors.push(`Session variable "${name}": Invalid JSON value "${variable.value}"`);
              }
            }
            break;
        }
      } catch (error) {
        errors.push(`Session variable "${name}": Value validation error - ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  });

  return {
    isValid: errors.length === 0,
    errors
  };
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
    const nodeAny = node as any;
    if (nodeAny.properties && nodeAny.properties.length > 0) {
      errors.push(`Node ${nodeIndex + 1}: Still contains legacy properties array`);
    }
    if (nodeAny.propertyValues && nodeAny.propertyValues.length > 0) {
      errors.push(`Node ${nodeIndex + 1}: Still contains legacy propertyValues array`);
    }
  });

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validates complete flow data including session variables
 */
export function validateCompleteFlowData(flowData: FlowData): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  // Validate basic flow structure
  if (!flowData.id) {
    errors.push('Flow data: Missing ID');
  }

  if (!flowData.name || flowData.name.trim() === '') {
    errors.push('Flow data: Missing or empty name');
  }

  if (!Array.isArray(flowData.nodes)) {
    errors.push('Flow data: nodes must be an array');
  }

  if (!Array.isArray(flowData.edges)) {
    errors.push('Flow data: edges must be an array');
  }

  if (!Array.isArray(flowData.flowProperties)) {
    errors.push('Flow data: flowProperties must be an array');
  }

  if (!Array.isArray(flowData.sessionVariables)) {
    errors.push('Flow data: sessionVariables must be an array');
  }

  // Validate flow properties and nodes
  if (Array.isArray(flowData.flowProperties) && Array.isArray(flowData.nodes)) {
    const propertyValidation = validateMigratedData(flowData.flowProperties, flowData.nodes);
    errors.push(...propertyValidation.errors);
  }

  // Validate session variables
  if (Array.isArray(flowData.sessionVariables)) {
    const sessionValidation = validateSessionVariableData(flowData.sessionVariables);
    errors.push(...sessionValidation.errors);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}/**
 
* Migrates legacy transitions to new conditional transition format
 */
export function migrateTransitionsToConditional(flowData: any): FlowData {
  const updatedNodes = flowData.nodes.map((node: any) => {
    if (!node.transitions || !Array.isArray(node.transitions)) {
      return node;
    }

    const migratedTransitions = node.transitions.map((transition: any) => {
      // If transition already has type, it's already migrated
      if (transition.type) {
        return transition;
      }

      // Legacy transitions default to 'Always' type
      return {
        ...transition,
        type: 'Always' as const
      };
    });

    return {
      ...node,
      transitions: migratedTransitions
    };
  });

  return {
    ...flowData,
    nodes: updatedNodes
  };
}

/**
 * Checks if flow data needs transition migration
 */
export function needsTransitionMigration(flowData: any): boolean {
  if (!flowData.nodes || !Array.isArray(flowData.nodes)) {
    return false;
  }

  return flowData.nodes.some((node: any) => 
    node.transitions && 
    Array.isArray(node.transitions) && 
    node.transitions.some((transition: any) => !transition.type)
  );
}

/**
 * Validates transition data structure
 */
export function validateTransitionData(nodes: Node[]): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const validTransitionTypes = ['Always', 'Otherwise', 'Conditional'];
  const validOperators = ['equals', 'not_equals', 'greater_than', 'less_than', 'greater_equal', 'less_equal', 'contains', 'not_contains', 'is_empty', 'is_not_empty'];

  nodes.forEach((node, nodeIndex) => {
    if (!node.transitions || !Array.isArray(node.transitions)) {
      return;
    }

    node.transitions.forEach((transition, transitionIndex) => {
      const transitionRef = `Node ${nodeIndex + 1}, transition ${transitionIndex + 1}`;

      // Validate required fields
      if (!transition.id) {
        errors.push(`${transitionRef}: Missing transition ID`);
      }

      if (!transition.label || transition.label.trim() === '') {
        errors.push(`${transitionRef}: Missing or empty label`);
      }

      if (!transition.type) {
        errors.push(`${transitionRef}: Missing transition type`);
      } else if (!validTransitionTypes.includes(transition.type)) {
        errors.push(`${transitionRef}: Invalid transition type "${transition.type}"`);
      }

      // Validate conditional transitions
      if (transition.type === 'Conditional') {
        if (!transition.condition) {
          errors.push(`${transitionRef}: Conditional transition missing condition`);
        } else {
          const condition = transition.condition;

          if (!condition.id) {
            errors.push(`${transitionRef}: Condition missing ID`);
          }

          if (!condition.leftOperand || condition.leftOperand.trim() === '') {
            errors.push(`${transitionRef}: Condition missing left operand`);
          }

          if (!condition.operator) {
            errors.push(`${transitionRef}: Condition missing operator`);
          } else if (!validOperators.includes(condition.operator)) {
            errors.push(`${transitionRef}: Invalid condition operator "${condition.operator}"`);
          }

          if (!condition.rightOperand || condition.rightOperand.trim() === '') {
            errors.push(`${transitionRef}: Condition missing right operand`);
          }
        }
      } else if (transition.condition) {
        errors.push(`${transitionRef}: Non-conditional transition should not have condition`);
      }
    });
  });

  return {
    isValid: errors.length === 0,
    errors
  };
}/**
 *
 Migrates legacy string conditions to new conditional format
 */
export function migrateConditionsToConditional(flowData: any): FlowData {
  const updatedNodes = flowData.nodes.map((node: any) => {
    const updatedNode = { ...node };

    // Migrate management info conditions
    if (updatedNode.managementInfo && Array.isArray(updatedNode.managementInfo)) {
      updatedNode.managementInfo = updatedNode.managementInfo.map((info: any) => {
        if (typeof info.condition === 'string') {
          // Convert string condition to new format
          const conditionExpression = {
            type: info.condition.trim() === '' ? 'Always' : 'Conditional',
            ...(info.condition.trim() !== '' && {
              conditionalExpression: {
                id: `condition-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
                leftOperand: info.condition, // Keep original string as leftOperand for now
                operator: 'equals',
                rightOperand: 'true'
              }
            })
          };
          
          return {
            ...info,
            condition: conditionExpression
          };
        }
        return info;
      });
    }

    // Migrate prompt conditions
    if (updatedNode.prompts && Array.isArray(updatedNode.prompts)) {
      updatedNode.prompts = updatedNode.prompts.map((prompt: any) => {
        if (typeof prompt.condition === 'string') {
          // Convert string condition to new format
          const conditionExpression = {
            type: prompt.condition.trim() === '' ? 'Always' : 'Conditional',
            ...(prompt.condition.trim() !== '' && {
              conditionalExpression: {
                id: `condition-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
                leftOperand: prompt.condition, // Keep original string as leftOperand for now
                operator: 'equals',
                rightOperand: 'true'
              }
            })
          };
          
          return {
            ...prompt,
            condition: conditionExpression
          };
        }
        return prompt;
      });
    }

    return updatedNode;
  });

  return {
    ...flowData,
    nodes: updatedNodes
  };
}

/**
 * Checks if flow data needs condition migration
 */
export function needsConditionMigration(flowData: any): boolean {
  if (!flowData.nodes || !Array.isArray(flowData.nodes)) {
    return false;
  }

  return flowData.nodes.some((node: any) => {
    // Check management info conditions
    if (node.managementInfo && Array.isArray(node.managementInfo)) {
      if (node.managementInfo.some((info: any) => typeof info.condition === 'string')) {
        return true;
      }
    }

    // Check prompt conditions
    if (node.prompts && Array.isArray(node.prompts)) {
      if (node.prompts.some((prompt: any) => typeof prompt.condition === 'string')) {
        return true;
      }
    }

    return false;
  });
}

/**
 * Validates condition data structure
 */
export function validateConditionData(nodes: Node[]): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  const validConditionTypes = ['Always', 'Never', 'Conditional'];
  const validOperators = ['equals', 'not_equals', 'greater_than', 'less_than', 'greater_equal', 'less_equal', 'contains', 'not_contains', 'is_empty', 'is_not_empty'];

  nodes.forEach((node, nodeIndex) => {
    // Validate management info conditions
    if (node.managementInfo && Array.isArray(node.managementInfo)) {
      node.managementInfo.forEach((info, infoIndex) => {
        const infoRef = `Node ${nodeIndex + 1}, management info ${infoIndex + 1}`;
        
        if (typeof info.condition === 'object') {
          const condition = info.condition;
          
          if (!condition.type) {
            errors.push(`${infoRef}: Missing condition type`);
          } else if (!validConditionTypes.includes(condition.type)) {
            errors.push(`${infoRef}: Invalid condition type "${condition.type}"`);
          }

          if (condition.type === 'Conditional') {
            if (!condition.conditionalExpression) {
              errors.push(`${infoRef}: Conditional condition missing expression`);
            } else {
              const expr = condition.conditionalExpression;
              
              if (!expr.id) {
                errors.push(`${infoRef}: Conditional expression missing ID`);
              }
              
              if (!expr.leftOperand || expr.leftOperand.trim() === '') {
                errors.push(`${infoRef}: Conditional expression missing left operand`);
              }
              
              if (!expr.operator) {
                errors.push(`${infoRef}: Conditional expression missing operator`);
              } else if (!validOperators.includes(expr.operator)) {
                errors.push(`${infoRef}: Invalid conditional expression operator "${expr.operator}"`);
              }
              
              if (!expr.rightOperand || expr.rightOperand.trim() === '') {
                errors.push(`${infoRef}: Conditional expression missing right operand`);
              }
            }
          } else if (condition.conditionalExpression) {
            errors.push(`${infoRef}: Non-conditional condition should not have expression`);
          }
        }
      });
    }

    // Validate prompt conditions
    if (node.prompts && Array.isArray(node.prompts)) {
      node.prompts.forEach((prompt, promptIndex) => {
        const promptRef = `Node ${nodeIndex + 1}, prompt ${promptIndex + 1}`;
        
        if (typeof prompt.condition === 'object') {
          const condition = prompt.condition;
          
          if (!condition.type) {
            errors.push(`${promptRef}: Missing condition type`);
          } else if (!validConditionTypes.includes(condition.type)) {
            errors.push(`${promptRef}: Invalid condition type "${condition.type}"`);
          }

          if (condition.type === 'Conditional') {
            if (!condition.conditionalExpression) {
              errors.push(`${promptRef}: Conditional condition missing expression`);
            } else {
              const expr = condition.conditionalExpression;
              
              if (!expr.id) {
                errors.push(`${promptRef}: Conditional expression missing ID`);
              }
              
              if (!expr.leftOperand || expr.leftOperand.trim() === '') {
                errors.push(`${promptRef}: Conditional expression missing left operand`);
              }
              
              if (!expr.operator) {
                errors.push(`${promptRef}: Conditional expression missing operator`);
              } else if (!validOperators.includes(expr.operator)) {
                errors.push(`${promptRef}: Invalid conditional expression operator "${expr.operator}"`);
              }
              
              if (!expr.rightOperand || expr.rightOperand.trim() === '') {
                errors.push(`${promptRef}: Conditional expression missing right operand`);
              }
            }
          } else if (condition.conditionalExpression) {
            errors.push(`${promptRef}: Non-conditional condition should not have expression`);
          }
        }
      });
    }
  });

  return {
    isValid: errors.length === 0,
    errors
  };
}