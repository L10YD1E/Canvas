/**
 * Flow persistence layer with session variable support
 * Handles serialization, deserialization, and migration of flow data including session variables
 */

import type { 
  FlowData, 
  SessionVariable, 
  SessionVariableType, 
  SessionScope,
  SessionVariableValidationResult 
} from './types';
import { migrateStatePropertiesToFlow, needsMigration, validateMigratedData, migrateFlowDataForSessionVariables, migrateTransitionsToConditional, needsTransitionMigration, migrateConditionsToConditional, needsConditionMigration } from './migration';

/**
 * Serializes session variable values based on their type
 */
export function serializeSessionVariableValue(value: any, type: SessionVariableType): string {
  switch (type) {
    case 'String':
      return String(value || '');
    case 'Boolean':
      return String(Boolean(value));
    case 'Integer':
      return String(parseInt(String(value)) || 0);
    case 'Float':
      return String(parseFloat(String(value)) || 0);
    case 'Map':
      if (typeof value === 'object' && value !== null) {
        return JSON.stringify(value);
      }
      return JSON.stringify({});
    case 'Object':
      if (typeof value === 'object' && value !== null) {
        return JSON.stringify(value);
      }
      return JSON.stringify({});
    default:
      return String(value || '');
  }
}

/**
 * Deserializes session variable values based on their type
 */
export function deserializeSessionVariableValue(value: string, type: SessionVariableType): any {
  if (!value) {
    switch (type) {
      case 'String': return '';
      case 'Boolean': return false;
      case 'Integer': return 0;
      case 'Float': return 0;
      case 'Map': return {};
      case 'Object': return {};
      default: return '';
    }
  }

  switch (type) {
    case 'String':
      return value;
    case 'Boolean':
      return value.toLowerCase() === 'true';
    case 'Integer':
      return parseInt(value) || 0;
    case 'Float':
      return parseFloat(value) || 0;
    case 'Map':
    case 'Object':
      try {
        return JSON.parse(value);
      } catch {
        return type === 'Map' ? {} : {};
      }
    default:
      return value;
  }
}

/**
 * Validates session variable data
 */
export function validateSessionVariable(variable: SessionVariable): SessionVariableValidationResult {
  const errors: string[] = [];

  // Validate name
  if (!variable.name || variable.name.trim() === '') {
    errors.push('Session variable name cannot be empty');
  }

  // Validate type
  const validTypes: SessionVariableType[] = ['String', 'Boolean', 'Integer', 'Float', 'Map', 'Object'];
  if (!validTypes.includes(variable.type)) {
    errors.push(`Invalid session variable type: ${variable.type}`);
  }

  // Validate scope
  const validScopes: SessionScope[] = ['Local', 'Global'];
  if (!validScopes.includes(variable.scope)) {
    errors.push(`Invalid session variable scope: ${variable.scope}`);
  }

  // Validate value based on type
  try {
    const deserializedValue = deserializeSessionVariableValue(variable.value, variable.type);
    
    switch (variable.type) {
      case 'Integer':
        if (variable.value && variable.value !== '0' && deserializedValue === 0) {
          errors.push(`Invalid integer value for session variable ${variable.name}: ${variable.value}`);
        }
        break;
      case 'Float':
        if (variable.value && variable.value !== '0' && deserializedValue === 0) {
          errors.push(`Invalid float value for session variable ${variable.name}: ${variable.value}`);
        }
        break;
      case 'Boolean':
        if (variable.value && !['true', 'false', ''].includes(variable.value.toLowerCase())) {
          errors.push(`Invalid boolean value for session variable ${variable.name}: ${variable.value}`);
        }
        break;
      case 'Map':
        if (variable.value) {
          try {
            const parsed = JSON.parse(variable.value);
            if (typeof parsed !== 'object' || Array.isArray(parsed)) {
              errors.push(`Invalid map value for session variable ${variable.name}: must be an object`);
            }
          } catch {
            errors.push(`Invalid JSON for map variable ${variable.name}: ${variable.value}`);
          }
        }
        break;
      case 'Object':
        if (variable.value) {
          try {
            JSON.parse(variable.value);
          } catch {
            errors.push(`Invalid JSON for object variable ${variable.name}: ${variable.value}`);
          }
        }
        break;
    }
  } catch (error) {
    errors.push(`Invalid value for session variable ${variable.name}: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Validates all session variables in a flow
 */
export function validateSessionVariables(sessionVariables: SessionVariable[]): SessionVariableValidationResult {
  const errors: string[] = [];
  const names = new Set<string>();

  for (const variable of sessionVariables) {
    // Check for duplicate names
    if (names.has(variable.name)) {
      errors.push(`Duplicate session variable name: ${variable.name}`);
    } else {
      names.add(variable.name);
    }

    // Validate individual variable
    const validation = validateSessionVariable(variable);
    errors.push(...validation.errors);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}



/**
 * Serializes flow data to JSON string with session variables
 */
export function serializeFlowData(flowData: FlowData): string {
  // Ensure session variables are included
  const migratedData = migrateFlowDataForSessionVariables(flowData);
  
  // Validate session variables before serialization
  if (migratedData.sessionVariables && migratedData.sessionVariables.length > 0) {
    const validation = validateSessionVariables(migratedData.sessionVariables);
    if (!validation.isValid) {
      throw new Error(`Session variable validation failed: ${validation.errors.join(', ')}`);
    }
  }

  return JSON.stringify(migratedData, null, 2);
}

/**
 * Deserializes flow data from JSON string with session variable support
 */
export function deserializeFlowData(jsonData: string): FlowData {
  try {
    const parsedData = JSON.parse(jsonData);
    
    // Check if this is legacy data that needs migration
    if (needsMigration(parsedData.nodes)) {
      const migrationResult = migrateStatePropertiesToFlow(parsedData.nodes);
      
      // Validate migration results
      const validation = validateMigratedData(migrationResult.flowProperties, migrationResult.updatedNodes);
      if (!validation.isValid) {
        throw new Error(`Migration validation failed: ${validation.errors.join(', ')}`);
      }

      // Create migrated flow data
      const migratedFlowData: FlowData = {
        id: parsedData.id,
        name: parsedData.name,
        nodes: migrationResult.updatedNodes,
        edges: parsedData.edges || [],
        flowProperties: migrationResult.flowProperties,
        sessionVariables: parsedData.sessionVariables || []
      };

      let finalMigratedData = migrateFlowDataForSessionVariables(migratedFlowData);
      
      // Migrate transitions to conditional format if needed
      if (needsTransitionMigration(finalMigratedData)) {
        finalMigratedData = migrateTransitionsToConditional(finalMigratedData);
      }
      
      // Migrate conditions to conditional format if needed
      if (needsConditionMigration(finalMigratedData)) {
        finalMigratedData = migrateConditionsToConditional(finalMigratedData);
      }
      
      return finalMigratedData;
    }

    // Handle new format data
    const flowData: FlowData = {
      id: parsedData.id,
      name: parsedData.name,
      nodes: parsedData.nodes || [],
      edges: parsedData.edges || [],
      flowProperties: parsedData.flowProperties || [],
      sessionVariables: parsedData.sessionVariables || []
    };

    // Migrate to ensure session variables field exists
    let migratedData = migrateFlowDataForSessionVariables(flowData);

    // Migrate transitions to conditional format if needed
    if (needsTransitionMigration(migratedData)) {
      migratedData = migrateTransitionsToConditional(migratedData);
    }

    // Migrate conditions to conditional format if needed
    if (needsConditionMigration(migratedData)) {
      migratedData = migrateConditionsToConditional(migratedData);
    }

    // Validate session variables
    if (migratedData.sessionVariables && migratedData.sessionVariables.length > 0) {
      const validation = validateSessionVariables(migratedData.sessionVariables);
      if (!validation.isValid) {
        throw new Error(`Session variable validation failed: ${validation.errors.join(', ')}`);
      }
    }

    return migratedData;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error(`Invalid JSON format: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Creates a new session variable with default values
 */
export function createSessionVariable(
  name: string, 
  type: SessionVariableType = 'String', 
  scope: SessionScope = 'Local'
): SessionVariable {
  const now = new Date();
  
  return {
    id: `session-var-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    name,
    type,
    scope,
    value: serializeSessionVariableValue('', type),
    createdAt: now,
    updatedAt: now
  };
}

/**
 * Updates a session variable's value
 */
export function updateSessionVariable(
  variable: SessionVariable, 
  updates: Partial<Pick<SessionVariable, 'name' | 'type' | 'scope' | 'value' | 'description'>>
): SessionVariable {
  // Ensure we get a new timestamp
  const now = new Date(Date.now() + 1);
  const updatedVariable = {
    ...variable,
    ...updates,
    updatedAt: now
  };

  // If type changed, re-serialize the value
  if (updates.type && updates.type !== variable.type) {
    const deserializedValue = deserializeSessionVariableValue(variable.value, variable.type);
    updatedVariable.value = serializeSessionVariableValue(deserializedValue, updates.type);
  }

  return updatedVariable;
}



/**
 * Gets session variables by scope
 */
export function getSessionVariablesByScope(
  sessionVariables: SessionVariable[], 
  scope: SessionScope
): SessionVariable[] {
  return sessionVariables.filter(variable => variable.scope === scope);
}

/**
 * Finds session variable by name
 */
export function findSessionVariableByName(
  sessionVariables: SessionVariable[], 
  name: string
): SessionVariable | undefined {
  return sessionVariables.find(variable => variable.name === name);
}