<script lang="ts">
  import type { ConditionExpression, ConditionType, ConditionalExpression, FlowProperty, SessionVariable } from '../types';
  import { createEventDispatcher } from 'svelte';
  import ConditionalTransitionEditor from './ConditionalTransitionEditor.svelte';

  export let condition: ConditionExpression;
  export let flowProperties: FlowProperty[] = [];
  export let sessionVariables: SessionVariable[] = [];
  export let label: string = 'Condition';

  const dispatch = createEventDispatcher<{
    change: ConditionExpression;
  }>();

  function updateCondition() {
    dispatch('change', condition);
  }

  function handleConditionTypeChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    const newType = target.value as ConditionType;
    
    if (newType === 'Conditional' && !condition.conditionalExpression) {
      // Create a new conditional expression when switching to conditional
      condition.conditionalExpression = {
        id: `condition-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`,
        leftOperand: '',
        operator: 'equals',
        rightOperand: ''
      };
    } else if (newType !== 'Conditional') {
      // Remove conditional expression when switching away from conditional
      delete condition.conditionalExpression;
    }
    
    condition.type = newType;
    updateCondition();
  }

  function handleConditionalExpressionChange(event: CustomEvent<ConditionalExpression>) {
    if (condition.conditionalExpression) {
      condition.conditionalExpression = event.detail;
      updateCondition();
    }
  }
</script>

<div class="space-y-3">
  <div class="flex items-center justify-between">
    <label class="text-sm font-medium text-gray-700">{label}</label>
    <div class="flex items-center gap-2">
      {#if condition.type === 'Always'}
        <span class="px-2 py-1 text-xs bg-green-100 text-green-800 rounded">Always</span>
      {:else if condition.type === 'Never'}
        <span class="px-2 py-1 text-xs bg-red-100 text-red-800 rounded">Never</span>
      {:else if condition.type === 'Conditional'}
        <span class="px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">Conditional</span>
      {/if}
    </div>
  </div>

  <!-- Condition Type Selection -->
  <div>
    <label class="block text-xs font-medium text-gray-600 mb-1" for="condition-type">Type</label>
    <select
      id="condition-type"
      bind:value={condition.type}
      on:change={handleConditionTypeChange}
      class="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
    >
      <option value="Always">Always</option>
      <option value="Never">Never</option>
      <option value="Conditional">Conditional</option>
    </select>
  </div>

  <!-- Conditional Logic -->
  {#if condition.type === 'Conditional' && condition.conditionalExpression}
    <ConditionalTransitionEditor
      bind:condition={condition.conditionalExpression}
      {flowProperties}
      {sessionVariables}
      on:change={handleConditionalExpressionChange}
    />
  {/if}

  <!-- Description -->
  <div class="text-xs text-gray-500">
    {#if condition.type === 'Always'}
      This condition will always be true
    {:else if condition.type === 'Never'}
      This condition will never be true
    {:else if condition.type === 'Conditional'}
      This condition will be evaluated based on the expression above
    {/if}
  </div>
</div>