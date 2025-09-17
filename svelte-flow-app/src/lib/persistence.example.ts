/**
 * Example demonstrating the flow persistence and migration functionality
 */

import type { FlowData, LegacyNode } from './types';
import { migrateStatePropertiesToFlow, needsMigration, validateMigratedData } from './migration';

// Example legacy flow data (as it would be loaded from an old file)
const exampleLegacyFlow = {
  id: 'example-legacy-flow',
  name: 'Customer Service Flow (Legacy)',
  nodes: [
    {
      id: 'welcome-node',
      type: 'ask',
      name: 'Welcome',
      description: 'Greet the customer and collect basic information',
      x: 100,
      y: 100,
      selected: false,
      transitions: [
        { id: 'trans-1', label: 'Continue', targetNodeId: 'routing-node' }
      ],
      managementInfo: [],
      prompts: [
        {
          id: 'prompt-1',
          promptGroup: 'Audio-Initial',
          condition: '',
          prompt: 'Welcome to customer service. Please provide your account number.'
        }
      ],
      // Legacy property structure
      properties: [
        { id: 'prop-1', name: 'accountNumber', type: 'String' },
        { id: 'prop-2', name: 'customerTier', type: 'String' },
        { id: 'prop-3', name: 'isVIP', type: 'Boolean' }
      ],
      propertyValues: [
        { id: 'val-1', propertyName: 'accountNumber', value: '' },
        { id: 'val-2', propertyName: 'customerTier', value: 'Standard' },
        { id: 'val-3', propertyName: 'isVIP', value: 'false' }
      ]
    },
    {
      id: 'routing-node',
      type: 'decision',
      name: 'Route Customer',
      description: 'Route customer based on their tier and issue type',
      x: 300,
      y: 100,
      selected: false,
      transitions: [
        { id: 'trans-2', label: 'VIP Queue', targetNodeId: 'vip-node' },
        { id: 'trans-3', label: 'Standard Queue', targetNodeId: 'standard-node' }
      ],
      managementInfo: [
        {
          id: 'mgmt-1',
          condition: 'isVIP == true',
          event: 'ROUTE_VIP',
          eventData: 'priority=high'
        }
      ],
      prompts: [],
      // Legacy property structure with some different values
      properties: [
        { id: 'prop-4', name: 'accountNumber', type: 'String' }, // Duplicate
        { id: 'prop-5', name: 'queueType', type: 'String' },
        { id: 'prop-6', name: 'waitTime', type: 'Integer' }
      ],
      propertyValues: [
        { id: 'val-4', propertyName: 'accountNumber', value: '12345' }, // Override
        { id: 'val-5', propertyName: 'queueType', value: 'VIP' },
        { id: 'val-6', propertyName: 'waitTime', value: '5' }
      ]
    },
    {
      id: 'vip-node',
      type: 'play',
      name: 'VIP Message',
      x: 200,
      y: 250,
      selected: false,
      transitions: [],
      managementInfo: [],
      prompts: [
        {
          id: 'prompt-2',
          promptGroup: 'Audio-Initial',
          condition: '',
          prompt: 'Thank you for being a VIP customer. Connecting you to our priority queue.'
        }
      ],
      properties: [],
      propertyValues: []
    },
    {
      id: 'standard-node',
      type: 'play',
      name: 'Standard Message',
      x: 400,
      y: 250,
      selected: false,
      transitions: [],
      managementInfo: [],
      prompts: [
        {
          id: 'prompt-3',
          promptGroup: 'Audio-Initial',
          condition: '',
          prompt: 'Please hold while we connect you to the next available agent.'
        }
      ],
      properties: [],
      propertyValues: []
    }
  ] as LegacyNode[],
  edges: [
    {
      id: 'edge-1',
      from: 'welcome-node',
      to: 'routing-node',
      transitionId: 'trans-1',
      toAnchor: 'left'
    },
    {
      id: 'edge-2',
      from: 'routing-node',
      to: 'vip-node',
      transitionId: 'trans-2',
      toAnchor: 'top'
    },
    {
      id: 'edge-3',
      from: 'routing-node',
      to: 'standard-node',
      transitionId: 'trans-3',
      toAnchor: 'top'
    }
  ],
  flowProperties: [] // Empty in legacy format
};

// Example new format flow data
const exampleNewFlow: FlowData = {
  id: 'example-new-flow',
  name: 'Customer Service Flow (New Format)',
  nodes: [
    {
      id: 'welcome-node',
      type: 'ask',
      name: 'Welcome',
      description: 'Greet the customer and collect basic information',
      x: 100,
      y: 100,
      selected: false,
      transitions: [
        { id: 'trans-1', label: 'Continue', targetNodeId: 'routing-node' }
      ],
      managementInfo: [],
      prompts: [
        {
          id: 'prompt-1',
          promptGroup: 'Audio-Initial',
          condition: '',
          prompt: 'Welcome to customer service. Please provide your account number.'
        }
      ],
      // New property override structure
      propertyOverrides: [
        { id: 'override-1', propertyId: 'flow-prop-2', value: 'Premium', isOverridden: true }
      ]
    },
    {
      id: 'routing-node',
      type: 'decision',
      name: 'Route Customer',
      x: 300,
      y: 100,
      selected: false,
      transitions: [],
      managementInfo: [],
      prompts: [],
      propertyOverrides: [
        { id: 'override-2', propertyId: 'flow-prop-1', value: '67890', isOverridden: true },
        { id: 'override-3', propertyId: 'flow-prop-4', value: '3', isOverridden: true }
      ]
    }
  ],
  edges: [
    {
      id: 'edge-1',
      from: 'welcome-node',
      to: 'routing-node',
      transitionId: 'trans-1',
      toAnchor: 'left'
    }
  ],
  flowProperties: [
    {
      id: 'flow-prop-1',
      name: 'accountNumber',
      type: 'String',
      defaultValue: '',
      description: 'Customer account number'
    },
    {
      id: 'flow-prop-2',
      name: 'customerTier',
      type: 'String',
      defaultValue: 'Standard',
      description: 'Customer service tier (Standard, Premium, VIP)'
    },
    {
      id: 'flow-prop-3',
      name: 'isVIP',
      type: 'Boolean',
      defaultValue: 'false',
      description: 'Whether the customer has VIP status'
    },
    {
      id: 'flow-prop-4',
      name: 'waitTime',
      type: 'Integer',
      defaultValue: '10',
      description: 'Expected wait time in minutes'
    }
  ]
};

/**
 * Demonstrates loading and migrating a legacy flow
 */
export function demonstrateLegacyFlowMigration() {
  console.log('=== Legacy Flow Migration Demo ===\n');

  // Step 1: Check if migration is needed
  console.log('1. Checking if migration is needed...');
  const needsMigrationResult = needsMigration(exampleLegacyFlow.nodes);
  console.log(`   Migration needed: ${needsMigrationResult}\n`);

  if (needsMigrationResult) {
    // Step 2: Perform migration
    console.log('2. Performing migration...');
    const migrationResult = migrateStatePropertiesToFlow(exampleLegacyFlow.nodes);
    
    console.log(`   Properties found: ${migrationResult.migrationReport.propertiesFound}`);
    console.log(`   Flow properties created: ${migrationResult.migrationReport.propertiesMigrated}`);
    console.log(`   Property overrides created: ${migrationResult.migrationReport.overridesCreated}`);
    
    if (migrationResult.migrationReport.validationErrors.length > 0) {
      console.log('   Migration warnings:');
      migrationResult.migrationReport.validationErrors.forEach(error => {
        console.log(`     - ${error}`);
      });
    }
    console.log();

    // Step 3: Validate migrated data
    console.log('3. Validating migrated data...');
    const validation = validateMigratedData(migrationResult.flowProperties, migrationResult.updatedNodes);
    console.log(`   Validation passed: ${validation.isValid}`);
    
    if (!validation.isValid) {
      console.log('   Validation errors:');
      validation.errors.forEach(error => {
        console.log(`     - ${error}`);
      });
    }
    console.log();

    // Step 4: Create final flow data
    console.log('4. Creating final flow data structure...');
    const migratedFlowData: FlowData = {
      id: exampleLegacyFlow.id,
      name: exampleLegacyFlow.name,
      nodes: migrationResult.updatedNodes,
      edges: exampleLegacyFlow.edges,
      flowProperties: migrationResult.flowProperties
    };

    console.log(`   Flow ID: ${migratedFlowData.id}`);
    console.log(`   Flow Name: ${migratedFlowData.name}`);
    console.log(`   Nodes: ${migratedFlowData.nodes.length}`);
    console.log(`   Edges: ${migratedFlowData.edges.length}`);
    console.log(`   Flow Properties: ${migratedFlowData.flowProperties.length}`);
    console.log();

    // Step 5: Show flow properties
    console.log('5. Flow-level properties created:');
    migratedFlowData.flowProperties.forEach(prop => {
      console.log(`   - ${prop.name} (${prop.type}): "${prop.defaultValue}"`);
    });
    console.log();

    // Step 6: Show property overrides
    console.log('6. Property overrides by node:');
    migratedFlowData.nodes.forEach(node => {
      if (node.propertyOverrides && node.propertyOverrides.length > 0) {
        console.log(`   Node "${node.name || node.id}":`);
        node.propertyOverrides.forEach(override => {
          const property = migratedFlowData.flowProperties.find(p => p.id === override.propertyId);
          console.log(`     - ${property?.name}: "${override.value}" (overridden)`);
        });
      }
    });
    console.log();

    return migratedFlowData;
  }

  return null;
}

/**
 * Demonstrates loading a new format flow
 */
export function demonstrateNewFlowLoading() {
  console.log('=== New Format Flow Loading Demo ===\n');

  // Step 1: Check if migration is needed
  console.log('1. Checking if migration is needed...');
  const needsMigrationResult = needsMigration(exampleNewFlow.nodes);
  console.log(`   Migration needed: ${needsMigrationResult}\n`);

  // Step 2: Validate data
  console.log('2. Validating flow data...');
  const validation = validateMigratedData(exampleNewFlow.flowProperties, exampleNewFlow.nodes);
  console.log(`   Validation passed: ${validation.isValid}`);
  
  if (!validation.isValid) {
    console.log('   Validation errors:');
    validation.errors.forEach(error => {
      console.log(`     - ${error}`);
    });
  }
  console.log();

  // Step 3: Show flow structure
  console.log('3. Flow structure:');
  console.log(`   Flow ID: ${exampleNewFlow.id}`);
  console.log(`   Flow Name: ${exampleNewFlow.name}`);
  console.log(`   Nodes: ${exampleNewFlow.nodes.length}`);
  console.log(`   Edges: ${exampleNewFlow.edges.length}`);
  console.log(`   Flow Properties: ${exampleNewFlow.flowProperties.length}`);
  console.log();

  // Step 4: Show flow properties
  console.log('4. Flow-level properties:');
  exampleNewFlow.flowProperties.forEach(prop => {
    console.log(`   - ${prop.name} (${prop.type}): "${prop.defaultValue}"`);
    if (prop.description) {
      console.log(`     Description: ${prop.description}`);
    }
  });
  console.log();

  // Step 5: Show property overrides
  console.log('5. Property overrides by node:');
  exampleNewFlow.nodes.forEach(node => {
    if (node.propertyOverrides && node.propertyOverrides.length > 0) {
      console.log(`   Node "${node.name || node.id}":`);
      node.propertyOverrides.forEach(override => {
        const property = exampleNewFlow.flowProperties.find(p => p.id === override.propertyId);
        console.log(`     - ${property?.name}: "${override.value}" (overridden)`);
      });
    } else {
      console.log(`   Node "${node.name || node.id}": No overrides (using defaults)`);
    }
  });
  console.log();

  return exampleNewFlow;
}

/**
 * Demonstrates serialization and deserialization
 */
export function demonstrateSerialization() {
  console.log('=== Serialization Demo ===\n');

  // Use the new format flow for this demo
  const originalFlow = exampleNewFlow;

  console.log('1. Original flow data:');
  console.log(`   Properties: ${originalFlow.flowProperties.length}`);
  console.log(`   Nodes: ${originalFlow.nodes.length}`);
  console.log(`   Total overrides: ${originalFlow.nodes.reduce((sum, node) => sum + (node.propertyOverrides?.length || 0), 0)}`);
  console.log();

  // Serialize to JSON
  console.log('2. Serializing to JSON...');
  const serialized = JSON.stringify(originalFlow, null, 2);
  console.log(`   JSON size: ${serialized.length} characters`);
  console.log();

  // Deserialize from JSON
  console.log('3. Deserializing from JSON...');
  const deserialized = JSON.parse(serialized) as FlowData;
  console.log(`   Deserialized successfully: ${deserialized.id === originalFlow.id}`);
  console.log();

  // Validate deserialized data
  console.log('4. Validating deserialized data...');
  const validation = validateMigratedData(deserialized.flowProperties, deserialized.nodes);
  console.log(`   Validation passed: ${validation.isValid}`);
  console.log();

  // Check data integrity
  console.log('5. Checking data integrity...');
  const integrityChecks = [
    deserialized.id === originalFlow.id,
    deserialized.name === originalFlow.name,
    deserialized.nodes.length === originalFlow.nodes.length,
    deserialized.edges.length === originalFlow.edges.length,
    deserialized.flowProperties.length === originalFlow.flowProperties.length
  ];

  console.log(`   All integrity checks passed: ${integrityChecks.every(check => check)}`);
  console.log();

  return deserialized;
}

// Export the example data for use in tests or other demos
export { exampleLegacyFlow, exampleNewFlow };