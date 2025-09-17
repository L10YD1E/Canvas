/**
 * Example usage of the migration utility
 * This file demonstrates how to use the migration functions in practice
 */

import { migrateStatePropertiesToFlow, needsMigration, validateMigratedData } from './migration';
import type { Node, FlowData } from './types';

/**
 * Example function showing how to migrate a complete flow
 */
export function migrateFlow(flowData: FlowData): {
  migratedFlow: FlowData;
  migrationReport: {
    propertiesFound: number;
    propertiesMigrated: number;
    overridesCreated: number;
    validationErrors: string[];
  };
} {
  // Check if migration is needed
  if (!needsMigration(flowData.nodes)) {
    console.log('Flow does not need migration - already using new property system');
    return {
      migratedFlow: flowData,
      migrationReport: {
        propertiesFound: 0,
        propertiesMigrated: 0,
        overridesCreated: 0,
        validationErrors: []
      }
    };
  }

  console.log('Starting migration of flow:', flowData.name);

  // Perform the migration
  const migrationResult = migrateStatePropertiesToFlow(flowData.nodes);

  // Create the new flow data structure
  const migratedFlow: FlowData = {
    ...flowData,
    flowProperties: migrationResult.flowProperties,
    nodes: migrationResult.updatedNodes
  };

  // Validate the migrated data
  const validation = validateMigratedData(
    migrationResult.flowProperties,
    migrationResult.updatedNodes
  );

  if (!validation.isValid) {
    console.error('Migration validation failed:', validation.errors);
    throw new Error(`Migration validation failed: ${validation.errors.join(', ')}`);
  }

  // Log migration results
  console.log('Migration completed successfully:');
  console.log(`- Properties found: ${migrationResult.migrationReport.propertiesFound}`);
  console.log(`- Properties migrated: ${migrationResult.migrationReport.propertiesMigrated}`);
  console.log(`- Overrides created: ${migrationResult.migrationReport.overridesCreated}`);
  
  if (migrationResult.migrationReport.validationErrors.length > 0) {
    console.warn('Migration warnings:');
    migrationResult.migrationReport.validationErrors.forEach(error => {
      console.warn(`- ${error}`);
    });
  }

  return {
    migratedFlow,
    migrationReport: migrationResult.migrationReport
  };
}

/**
 * Example function showing how to handle migration in a flow editor context
 */
export function handleFlowLoad(flowData: FlowData): FlowData {
  try {
    // Check if the flow needs migration
    if (needsMigration(flowData.nodes)) {
      console.log('Legacy flow detected, performing automatic migration...');
      
      // Create a backup of the original flow (in a real app, you might save this)
      const backup = JSON.parse(JSON.stringify(flowData));
      console.log('Original flow backed up');

      // Perform migration
      const { migratedFlow, migrationReport } = migrateFlow(flowData);

      // Show user-friendly migration summary
      if (migrationReport.validationErrors.length > 0) {
        console.warn('Migration completed with warnings. Please review your flow.');
      } else {
        console.log('Flow successfully migrated to new property system!');
      }

      return migratedFlow;
    }

    // Flow is already using the new system
    return flowData;
  } catch (error) {
    console.error('Failed to migrate flow:', error);
    throw new Error('Flow migration failed. Please check your flow data and try again.');
  }
}

/**
 * Example of how to handle migration errors gracefully
 */
export function safeFlowMigration(flowData: FlowData): {
  success: boolean;
  migratedFlow?: FlowData;
  error?: string;
  warnings?: string[];
} {
  try {
    if (!needsMigration(flowData.nodes)) {
      return {
        success: true,
        migratedFlow: flowData
      };
    }

    const { migratedFlow, migrationReport } = migrateFlow(flowData);

    return {
      success: true,
      migratedFlow,
      warnings: migrationReport.validationErrors.length > 0 
        ? migrationReport.validationErrors 
        : undefined
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown migration error'
    };
  }
}