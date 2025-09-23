/**
 * Example usage of session variable migration functionality
 * This file demonstrates how to use the migration system for session variables
 */

import type { FlowData, SessionVariable } from './types';
import { 
  migrateFlowDataForSessionVariables,
  needsSessionVariableMigration,
  validateCompleteFlowData,
  migrateLegacySessionData
} from './migration';

// Example 1: Migrating a flow without session variables
export function exampleBasicSessionVariableMigration() {
  const flowWithoutSessionVariables = {
    id: 'example-flow-1',
    name: 'Example Flow Without Session Variables',
    nodes: [],
    edges: [],
    flowProperties: []
    // Missing sessionVariables field
  };

  console.log('Checking if migration is needed:', needsSessionVariableMigration(flowWithoutSessionVariables));
  // Output: true

  const migratedFlow = migrateFlowDataForSessionVariables(flowWithoutSessionVariables);
  
  console.log('After migration:', {
    hasSessionVariables: Array.isArray(migratedFlow.sessionVariables),
    sessionVariablesCount: migratedFlow.sessionVariables?.length || 0
  });
  // Output: { hasSessionVariables: true, sessionVariablesCount: 0 }

  return migratedFlow;
}

// Example 2: Migrating session variables with missing dates
export function exampleSessionVariableDateMigration() {
  const flowWithIncompleteSessionVariables = {
    id: 'example-flow-2',
    name: 'Example Flow With Incomplete Session Variables',
    nodes: [],
    edges: [],
    flowProperties: [],
    sessionVariables: [
      {
        id: 'var1',
        name: 'userName',
        type: 'String',
        scope: 'Local',
        value: 'John Doe'
        // Missing createdAt and updatedAt
      },
      {
        id: 'var2',
        name: 'sessionCount',
        type: 'Integer',
        scope: 'Global',
        value: '5',
        createdAt: '2023-01-01T00:00:00.000Z'
        // Missing updatedAt
      }
    ]
  };

  console.log('Checking if migration is needed:', needsSessionVariableMigration(flowWithIncompleteSessionVariables));
  // Output: true

  const migratedFlow = migrateFlowDataForSessionVariables(flowWithIncompleteSessionVariables);
  
  console.log('After migration, all variables have dates:', 
    migratedFlow.sessionVariables?.every(v => v.createdAt instanceof Date && v.updatedAt instanceof Date) || false
  );
  // Output: true

  return migratedFlow;
}

// Example 3: Complete flow validation after migration
export function exampleCompleteFlowValidation() {
  const flowData: FlowData = {
    id: 'example-flow-3',
    name: 'Example Complete Flow',
    nodes: [
      {
        id: 'node1',
        type: 'ask',
        x: 0,
        y: 0,
        selected: false,
        transitions: [],
        managementInfo: [],
        prompts: [],
        propertyOverrides: []
      }
    ],
    edges: [],
    flowProperties: [
      {
        id: 'prop1',
        name: 'testProperty',
        type: 'String',
        defaultValue: 'default'
      }
    ],
    sessionVariables: [
      {
        id: 'session1',
        name: 'testSession',
        type: 'String',
        scope: 'Local',
        value: 'test value',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ]
  };

  const validation = validateCompleteFlowData(flowData);
  
  console.log('Flow validation result:', {
    isValid: validation.isValid,
    errorCount: validation.errors.length,
    errors: validation.errors
  });

  return validation;
}

// Example 4: Handling legacy session data patterns
export function exampleLegacySessionDataMigration() {
  const flowWithPotentialLegacyData = {
    id: 'example-flow-4',
    name: 'Example Flow With Potential Legacy Data',
    nodes: [],
    edges: [],
    flowProperties: []
    // This example shows the structure for future legacy patterns
  };

  const legacyMigration = migrateLegacySessionData(flowWithPotentialLegacyData);
  
  console.log('Legacy migration result:', {
    legacyDataFound: legacyMigration.migrationReport.legacyDataFound,
    variablesMigrated: legacyMigration.migrationReport.variablesMigrated,
    validationErrors: legacyMigration.migrationReport.validationErrors,
    sessionVariables: legacyMigration.sessionVariables
  });

  return legacyMigration;
}

// Example 5: Complex migration scenario
export function exampleComplexMigrationScenario() {
  const complexFlow = {
    id: 'complex-example',
    name: 'Complex Migration Example',
    nodes: [],
    edges: [],
    flowProperties: [],
    sessionVariables: [
      {
        id: 'valid-var',
        name: 'validVariable',
        type: 'String',
        scope: 'Local',
        value: 'valid value',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'incomplete-var',
        name: 'incompleteVariable',
        type: 'Integer',
        scope: 'Global',
        value: '42'
        // Missing dates - will be migrated
      },
      {
        id: 'complex-var',
        name: 'complexVariable',
        type: 'Map',
        scope: 'Local',
        value: '{"key1": "value1", "key2": "value2"}',
        createdAt: '2023-01-01T00:00:00.000Z' // String date - will be converted
        // Missing updatedAt
      }
    ]
  };

  console.log('Initial migration check:', needsSessionVariableMigration(complexFlow));
  
  // Perform migration
  const migratedFlow = migrateFlowDataForSessionVariables(complexFlow);
  
  // Validate the result
  const validation = validateCompleteFlowData(migratedFlow);
  
  console.log('Complex migration results:', {
    migrationNeeded: needsSessionVariableMigration(complexFlow),
    postMigrationValid: validation.isValid,
    sessionVariableCount: migratedFlow.sessionVariables?.length || 0,
    allHaveDates: migratedFlow.sessionVariables?.every(v => 
      v.createdAt instanceof Date && v.updatedAt instanceof Date
    ) || false
  });

  return {
    originalFlow: complexFlow,
    migratedFlow,
    validation
  };
}

// Example usage function
export function runMigrationExamples() {
  console.log('=== Session Variable Migration Examples ===\n');

  console.log('1. Basic Migration:');
  exampleBasicSessionVariableMigration();
  console.log('');

  console.log('2. Date Migration:');
  exampleSessionVariableDateMigration();
  console.log('');

  console.log('3. Complete Flow Validation:');
  exampleCompleteFlowValidation();
  console.log('');

  console.log('4. Legacy Data Migration:');
  exampleLegacySessionDataMigration();
  console.log('');

  console.log('5. Complex Migration Scenario:');
  exampleComplexMigrationScenario();
  console.log('');

  console.log('=== Examples Complete ===');
}