<script lang="ts">
	import type { SessionVariable, SessionVariableType, SessionScope } from '$lib/types';
	import { createEventDispatcher } from 'svelte';


	export let sessionVariables: SessionVariable[] = [];

	const dispatch = createEventDispatcher<{
		sessionVariablesChange: { variables: SessionVariable[] };
	}>();

	let editingVariableId: string | null = null;
	let showDeleteConfirm = false;
	let variableToDelete: SessionVariable | null = null;

	function generateId(): string {
		return `session-var-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
	}

	function addSessionVariable() {
		const newVariable: SessionVariable = {
			id: generateId(),
			name: '',
			type: 'String',
			scope: 'Local',
			value: '', // Will be populated at runtime
			description: '',
			createdAt: new Date(),
			updatedAt: new Date()
		};

		sessionVariables = [...sessionVariables, newVariable];
		editingVariableId = newVariable.id;
		dispatch('sessionVariablesChange', { variables: sessionVariables });
	}

	function startEdit(variableId: string) {
		editingVariableId = variableId;
	}

	function cancelEdit() {
		editingVariableId = null;
	}

	function saveEdit(variable: SessionVariable) {
		// Basic validation
		if (!variable.name.trim()) {
			return;
		}

		// Update the variable
		variable.updatedAt = new Date();
		sessionVariables = sessionVariables.map((v) =>
			v.id === variable.id ? { ...variable, name: variable.name.trim() } : v
		);

		editingVariableId = null;
		dispatch('sessionVariablesChange', { variables: sessionVariables });
	}

	function confirmDelete(variable: SessionVariable) {
		variableToDelete = variable;
		showDeleteConfirm = true;
	}

	function executeDelete() {
		if (!variableToDelete) return;

		sessionVariables = sessionVariables.filter((v) => v.id !== variableToDelete!.id);
		dispatch('sessionVariablesChange', { variables: sessionVariables });

		showDeleteConfirm = false;
		variableToDelete = null;
	}

	function cancelDelete() {
		showDeleteConfirm = false;
		variableToDelete = null;
	}

	function handleKeydown(event: KeyboardEvent, variable: SessionVariable) {
		if (event.key === 'Enter') {
			event.preventDefault();
			saveEdit(variable);
		} else if (event.key === 'Escape') {
			event.preventDefault();
			cancelEdit();
		}
	}

	function handleTypeChange(variable: SessionVariable, newType: SessionVariableType) {
		variable.type = newType;
		// Reset value when type changes
		variable.value = '';
		variable.updatedAt = new Date();
	}


</script>

<div class="mt-8 border-t border-gray-300 pt-6">
	<!-- Header -->
	<div class="mb-4 flex items-center justify-between">
		<h3 class="text-lg font-semibold text-gray-800">Session Variables</h3>
		<button
			class="rounded bg-green-500 px-4 py-2 text-sm text-white transition-colors hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
			on:click={addSessionVariable}
			aria-label="Add new session variable"
			title="Create a new session variable"
		>
			<span class="flex items-center gap-2">
				<svg class="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
					<path
						fill-rule="evenodd"
						d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z"
						clip-rule="evenodd"
					/>
				</svg>
				Add Session Variable
			</span>
		</button>
	</div>

	<!-- Content -->
	{#if sessionVariables.length > 0}
		<div class="overflow-x-auto">
			<table class="w-full min-w-[700px] border-collapse border border-gray-300">
				<thead>
					<tr class="bg-gray-100">
						<th class="border border-gray-300 p-2 text-left text-xs font-medium text-gray-700 sm:p-3 sm:text-sm">
							Name
						</th>
						<th class="border border-gray-300 p-2 text-left text-xs font-medium text-gray-700 sm:p-3 sm:text-sm">
							Type
						</th>
						<th class="border border-gray-300 p-2 text-left text-xs font-medium text-gray-700 sm:p-3 sm:text-sm">
							Scope
						</th>

						<th class="hidden border border-gray-300 p-2 text-left text-xs font-medium text-gray-700 sm:p-3 sm:text-sm md:table-cell">
							Description
						</th>
						<th class="border border-gray-300 p-2 text-center text-xs font-medium text-gray-700 sm:p-3 sm:text-sm">
							Actions
						</th>
					</tr>
				</thead>
				<tbody>
					{#each sessionVariables as variable (variable.id)}
						<tr class="hover:bg-gray-50">
							<!-- Name Column -->
							<td class="border border-gray-300 p-2 sm:p-3">
								{#if editingVariableId === variable.id}
									<input
										type="text"
										bind:value={variable.name}
										placeholder="Variable name"
										class="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
										on:keydown={(e) => handleKeydown(e, variable)}
										aria-label="Variable name"
									/>
								{:else}
									<span class="font-medium text-gray-900">
										{variable.name || 'Unnamed Variable'}
									</span>
								{/if}
							</td>

							<!-- Type Column -->
							<td class="border border-gray-300 p-2 sm:p-3">
								{#if editingVariableId === variable.id}
									<select
										bind:value={variable.type}
										on:change={(e) => handleTypeChange(variable, (e.target as HTMLSelectElement).value as SessionVariableType)}
										class="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
										aria-label="Variable type"
									>
										<option value="String">String</option>
										<option value="Integer">Integer</option>
										<option value="Boolean">Boolean</option>
										<option value="Float">Float</option>
										<option value="Map">Map</option>
										<option value="Object">Object</option>
									</select>
								{:else}
									<span class="rounded bg-gray-100 px-2 py-1 text-xs font-medium text-gray-700">
										{variable.type}
									</span>
								{/if}
							</td>

							<!-- Scope Column -->
							<td class="border border-gray-300 p-2 sm:p-3">
								{#if editingVariableId === variable.id}
									<select
										bind:value={variable.scope}
										class="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
										aria-label="Variable scope"
									>
										<option value="Local">Local</option>
										<option value="Global">Global</option>
									</select>
								{:else}
									<span class="rounded px-2 py-1 text-xs font-medium"
										class:bg-blue-100={variable.scope === 'Local'}
										class:text-blue-800={variable.scope === 'Local'}
										class:bg-purple-100={variable.scope === 'Global'}
										class:text-purple-800={variable.scope === 'Global'}
									>
										{variable.scope}
									</span>
								{/if}
							</td>



							<!-- Description Column -->
							<td class="hidden border border-gray-300 p-2 sm:p-3 md:table-cell">
								{#if editingVariableId === variable.id}
									<input
										type="text"
										bind:value={variable.description}
										placeholder="Optional description"
										class="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
										on:keydown={(e) => handleKeydown(e, variable)}
										aria-label="Variable description"
									/>
								{:else}
									<span class="text-sm text-gray-600">
										{variable.description || ''}
									</span>
								{/if}
							</td>

							<!-- Actions Column -->
							<td class="border border-gray-300 p-2 sm:p-3">
								<div class="flex flex-wrap items-center justify-center gap-1 sm:gap-2">
									{#if editingVariableId === variable.id}
										<button
											class="rounded bg-green-500 px-2 py-1 text-xs text-white transition-colors hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-1"
											on:click={() => saveEdit(variable)}
											aria-label="Save changes"
										>
											Save
										</button>
										<button
											class="rounded bg-gray-500 px-2 py-1 text-xs text-white transition-colors hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-1"
											on:click={cancelEdit}
											aria-label="Cancel editing"
										>
											Cancel
										</button>
									{:else}
										<button
											class="rounded bg-blue-500 px-2 py-1 text-xs text-white transition-colors hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1"
											on:click={() => startEdit(variable.id)}
											aria-label="Edit variable"
										>
											Edit
										</button>
										<button
											class="rounded bg-red-500 px-2 py-1 text-xs text-white transition-colors hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-1"
											on:click={() => confirmDelete(variable)}
											aria-label="Delete variable"
										>
											Delete
										</button>
									{/if}
								</div>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else}
		<div class="flex flex-col items-center justify-center py-8 text-center">
			<div class="mb-4 text-3xl text-gray-400">🔧</div>
			<h4 class="mb-2 text-lg font-medium text-gray-900">No Session Variables</h4>
			<p class="mb-4 text-gray-600">
				Create session variables to store and manage data during flow execution.
			</p>
			<button
				class="rounded bg-green-500 px-4 py-2 text-white transition-colors hover:bg-green-600 focus:outline-none focus:ring-2 focus:ring-green-500 focus:ring-offset-2"
				on:click={addSessionVariable}
			>
				Add Your First Session Variable
			</button>
		</div>
	{/if}
</div>

<!-- Delete Confirmation Dialog -->
{#if showDeleteConfirm && variableToDelete}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
		<div class="mx-4 max-w-md rounded-lg bg-white p-6 shadow-xl">
			<div class="mb-4 flex items-center">
				<div class="mr-3 flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
					<span class="text-xl text-red-600">⚠️</span>
				</div>
				<h3 class="text-lg font-semibold text-gray-900">Delete Session Variable</h3>
			</div>

			<div class="mb-6">
				<p class="mb-2 text-gray-600">
					Are you sure you want to delete the session variable "<strong>{variableToDelete.name}</strong>"?
				</p>
				<p class="mt-3 text-sm text-gray-500">This action cannot be undone.</p>
			</div>

			<div class="flex justify-end gap-3">
				<button
					class="rounded bg-gray-100 px-4 py-2 text-gray-600 transition-colors hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-gray-500 focus:ring-offset-2"
					on:click={cancelDelete}
				>
					Cancel
				</button>
				<button
					class="rounded bg-red-500 px-4 py-2 text-white transition-colors hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
					on:click={executeDelete}
				>
					Delete Variable
				</button>
			</div>
		</div>
	</div>
{/if}