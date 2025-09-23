<script lang="ts">
	import type { FunctionConfig, FunctionPayloadParameter, SessionVariable, FlowProperty } from '$lib/types';

	// Component props
	export let functionConfig: FunctionConfig = {
		functionName: '',
		payloadParameters: []
	};
	export let sessionVariables: SessionVariable[] = [];
	export let flowProperties: FlowProperty[] = [];
	export let onConfigChange: (config: FunctionConfig) => void = () => {};

	// Local state for validation
	let functionNameError = '';
	let parameterValidationErrors: { [parameterId: string]: string[] } = {};
	let parameterValidationWarnings: { [parameterId: string]: string[] } = {};
	let hasValidationErrors = false;

	// Keyboard navigation state
	let editingParameterId: string | null = null;
	let pendingParameterName = '';

	// Element references for focus management
	let functionNameInput: HTMLInputElement;
	let addParameterButton: HTMLButtonElement;

	// Function name validation
	function validateFunctionName(name: string): string {
		if (!name) return ''; // Empty is allowed
		
		// Alphanumeric, hyphens, and underscores only
		const validPattern = /^[a-zA-Z0-9_-]+$/;
		if (!validPattern.test(name)) {
			return 'Function name can only contain letters, numbers, hyphens, and underscores';
		}
		
		if (name.length > 100) {
			return 'Function name must be 100 characters or less';
		}
		
		return '';
	}

	// Handle function name change
	function handleFunctionNameChange(event: Event) {
		const target = event.target as HTMLInputElement;
		const newName = target.value;
		
		functionNameError = validateFunctionName(newName);
		hasValidationErrors = !!functionNameError;
		
		const updatedConfig = {
			...functionConfig,
			functionName: newName
		};
		
		functionConfig = updatedConfig;
		onConfigChange(updatedConfig);
	}

	// Generate unique ID for new parameters
	function generateParameterId(): string {
		return `param-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
	}

	// Add new payload parameter
	function addParameter() {
		const newParameter: FunctionPayloadParameter = {
			id: generateParameterId(),
			name: '',
			variableReference: '',
			variableType: 'sessionVariable'
		};

		const updatedConfig = {
			...functionConfig,
			payloadParameters: [...functionConfig.payloadParameters, newParameter]
		};

		functionConfig = updatedConfig;
		onConfigChange(updatedConfig);

		// Focus the new parameter name input after DOM update
		setTimeout(() => {
			const newInput = document.getElementById(`param-name-${newParameter.id}`) as HTMLInputElement;
			if (newInput) {
				newInput.focus();
			}
		}, 0);
	}

	// Remove payload parameter
	function removeParameter(parameterId: string) {
		const parameterIndex = functionConfig.payloadParameters.findIndex(p => p.id === parameterId);
		
		const updatedConfig = {
			...functionConfig,
			payloadParameters: functionConfig.payloadParameters.filter(p => p.id !== parameterId)
		};

		functionConfig = updatedConfig;
		onConfigChange(updatedConfig);

		// Focus management after removal
		setTimeout(() => {
			if (updatedConfig.payloadParameters.length > 0) {
				// Focus the previous parameter or the first one if we removed the first
				const targetIndex = Math.max(0, parameterIndex - 1);
				const targetParameter = updatedConfig.payloadParameters[targetIndex];
				if (targetParameter) {
					const targetInput = document.getElementById(`param-name-${targetParameter.id}`) as HTMLInputElement;
					if (targetInput) {
						targetInput.focus();
					}
				}
			} else {
				// Focus the add parameter button if no parameters left
				if (addParameterButton) {
					addParameterButton.focus();
				}
			}
		}, 0);
	}

	// Update parameter name
	function updateParameterName(parameterId: string, newName: string) {
		const updatedConfig = {
			...functionConfig,
			payloadParameters: functionConfig.payloadParameters.map(p => 
				p.id === parameterId ? { ...p, name: newName } : p
			)
		};

		functionConfig = updatedConfig;
		onConfigChange(updatedConfig);
	}

	// Update parameter variable selection
	function updateParameterVariable(parameterId: string, variableReference: string, variableType: 'sessionVariable' | 'flowProperty') {
		const updatedConfig = {
			...functionConfig,
			payloadParameters: functionConfig.payloadParameters.map(p => 
				p.id === parameterId ? { ...p, variableReference, variableType } : p
			)
		};

		functionConfig = updatedConfig;
		onConfigChange(updatedConfig);
	}

	// Get display name for a variable reference
	function getVariableDisplayName(variableReference: string, variableType: 'sessionVariable' | 'flowProperty'): string {
		if (!variableReference) return 'Not selected';
		
		if (variableType === 'sessionVariable') {
			const variable = sessionVariables?.find(v => v.id === variableReference);
			return variable ? `${variable.name} (${variable.type}, ${variable.scope})` : 'Unknown variable';
		} else {
			const property = flowProperties?.find(p => p.id === variableReference);
			return property ? `${property.name} (${property.type})` : 'Unknown property';
		}
	}

	// Validate payload parameters
	function validatePayloadParameters() {
		const errors: { [parameterId: string]: string[] } = {};
		const warnings: { [parameterId: string]: string[] } = {};
		
		// Track parameter names for duplicate detection
		const parameterNames = new Map<string, string[]>();
		
		functionConfig.payloadParameters?.forEach(parameter => {
			const paramErrors: string[] = [];
			const paramWarnings: string[] = [];
			
			// Validate parameter name
			if (!parameter.name?.trim()) {
				paramWarnings.push('Parameter name is empty');
			} else {
				// Track for duplicate detection
				const trimmedName = parameter.name.trim().toLowerCase();
				if (!parameterNames.has(trimmedName)) {
					parameterNames.set(trimmedName, []);
				}
				parameterNames.get(trimmedName)!.push(parameter.id);
			}
			
			// Validate variable selection
			if (!parameter.variableReference) {
				paramWarnings.push('No variable selected');
			} else {
				// Validate that the referenced variable still exists
				if (parameter.variableType === 'sessionVariable') {
					const variable = sessionVariables?.find(v => v.id === parameter.variableReference);
					if (!variable) {
						paramWarnings.push('Referenced session variable no longer exists');
					}
				} else {
					const property = flowProperties?.find(p => p.id === parameter.variableReference);
					if (!property) {
						paramWarnings.push('Referenced flow property no longer exists');
					}
				}
			}
			
			if (paramErrors.length > 0) {
				errors[parameter.id] = paramErrors;
			}
			if (paramWarnings.length > 0) {
				warnings[parameter.id] = paramWarnings;
			}
		});
		
		// Check for duplicate parameter names
		parameterNames.forEach((parameterIds, name) => {
			if (parameterIds.length > 1) {
				parameterIds.forEach(parameterId => {
					if (!errors[parameterId]) {
						errors[parameterId] = [];
					}
					errors[parameterId].push('Duplicate parameter name');
				});
			}
		});
		
		parameterValidationErrors = errors;
		parameterValidationWarnings = warnings;
		
		// Update overall validation state
		const functionNameHasError = !!functionNameError;
		const parametersHaveErrors = Object.keys(errors).length > 0;
		hasValidationErrors = functionNameHasError || parametersHaveErrors;
	}

	// Keyboard event handlers
	function handleKeydown(event: KeyboardEvent, context: string, parameterId?: string) {
		switch (event.key) {
			case 'Enter':
				if (context === 'parameter-name' && parameterId) {
					event.preventDefault();
					commitParameterNameEdit(parameterId);
					// Move focus to variable type select
					setTimeout(() => {
						const varTypeSelect = document.getElementById(`var-type-${parameterId}`) as HTMLSelectElement;
						if (varTypeSelect) {
							varTypeSelect.focus();
						}
					}, 0);
				} else if (context === 'add-parameter') {
					event.preventDefault();
					addParameter();
				}
				break;
			case 'Escape':
				if (context === 'parameter-name' && parameterId) {
					event.preventDefault();
					cancelParameterNameEdit(parameterId);
				}
				break;
			case 'Delete':
			case 'Backspace':
				if (context === 'parameter-remove' && parameterId && (event.ctrlKey || event.metaKey)) {
					event.preventDefault();
					removeParameter(parameterId);
				}
				break;
		}
	}

	// Start editing parameter name
	function startParameterNameEdit(parameterId: string) {
		const parameter = functionConfig.payloadParameters.find(p => p.id === parameterId);
		if (parameter) {
			editingParameterId = parameterId;
			pendingParameterName = parameter.name;
		}
	}

	// Commit parameter name edit
	function commitParameterNameEdit(parameterId: string) {
		if (editingParameterId === parameterId) {
			updateParameterName(parameterId, pendingParameterName);
			editingParameterId = null;
			pendingParameterName = '';
		}
	}

	// Cancel parameter name edit
	function cancelParameterNameEdit(parameterId: string) {
		if (editingParameterId === parameterId) {
			editingParameterId = null;
			pendingParameterName = '';
		}
	}

	// Handle parameter name input during editing
	function handleParameterNameInput(event: Event, parameterId: string) {
		const target = event.target as HTMLInputElement;
		if (editingParameterId === parameterId) {
			pendingParameterName = target.value;
		} else {
			updateParameterName(parameterId, target.value);
		}
	}

	// Reactive validation
	$: {
		validatePayloadParameters();
	}
</script>

<div class="space-y-6" role="form" aria-labelledby="function-config-title">
	<!-- Function Name Section -->
	<section class="space-y-3" aria-labelledby="function-name-section">
		<div class="flex items-center gap-2">
			<h4 id="function-config-title" class="text-sm font-medium text-gray-700">Function Configuration</h4>
		</div>
		
		<div class="space-y-2">
			<label for="function-name" class="block text-sm font-medium text-gray-700">
				Function Name
			</label>
			<input
				bind:this={functionNameInput}
				id="function-name"
				type="text"
				tabindex="0"
				class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm
					{functionNameError ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : ''}"
				placeholder="Enter function name (optional)"
				value={functionConfig.functionName}
				on:input={handleFunctionNameChange}
				on:keydown={(e) => handleKeydown(e, 'function-name')}
				aria-describedby={functionNameError ? 'function-name-error function-name-help' : 'function-name-help'}
				aria-invalid={functionNameError ? 'true' : 'false'}
			/>
			{#if functionNameError}
				<p id="function-name-error" class="text-sm text-red-600" role="alert" aria-live="polite">
					{functionNameError}
				</p>
			{/if}
			<p id="function-name-help" class="text-xs text-gray-500">
				Leave empty if no function should be called. Only letters, numbers, hyphens, and underscores are allowed.
			</p>
		</div>
	</section>

	<!-- Payload Configuration Section -->
	<section class="space-y-3" aria-labelledby="payload-config-title">
		<div class="flex items-center justify-between">
			<h4 id="payload-config-title" class="text-sm font-medium text-gray-700">Payload Configuration</h4>
			<span class="text-xs text-gray-500" aria-live="polite" aria-label="Parameter count">
				{functionConfig.payloadParameters?.length || 0} parameters
			</span>
		</div>
		
		<!-- Validation Summary -->
		{#if hasValidationErrors}
			<div 
				class="rounded-md border border-red-200 bg-red-50 p-3" 
				role="alert" 
				aria-live="assertive"
				aria-labelledby="validation-summary-title"
			>
				<div class="flex items-start">
					<div class="flex-shrink-0">
						<svg class="h-4 w-4 text-red-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
							<path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clip-rule="evenodd" />
						</svg>
					</div>
					<div class="ml-2">
						<h5 id="validation-summary-title" class="text-sm font-medium text-red-800">Configuration Errors</h5>
						<p class="mt-1 text-xs text-red-700">
							Please fix the validation errors before saving.
						</p>
					</div>
				</div>
			</div>
		{/if}
		
		{#if !functionConfig.payloadParameters || functionConfig.payloadParameters.length === 0}
			<div class="rounded-md bg-gray-50 p-4 text-center" role="status" aria-label="No payload parameters configured">
				<p class="text-sm text-gray-600">
					No payload parameters configured yet.
					<br />
					Add parameters to pass data to your function.
				</p>
			</div>
		{:else}
			<div class="space-y-3" role="list" aria-label="Payload parameters">
				{#each functionConfig.payloadParameters as parameter (parameter.id)}
					<div class="rounded-md border border-gray-200 bg-white p-4" role="listitem" aria-labelledby="param-label-{parameter.id}">
						<div class="space-y-3">
							<div class="sr-only" id="param-label-{parameter.id}">
								Parameter {(functionConfig.payloadParameters?.indexOf(parameter) || 0) + 1}: {parameter.name || 'unnamed'}
							</div>
							<!-- Parameter Name Input -->
							<div class="flex items-center justify-between">
								<div class="flex-1 mr-3">
									<label for="param-name-{parameter.id}" class="block text-xs font-medium text-gray-700 mb-1">
										Parameter Name
									</label>
									<input
										id="param-name-{parameter.id}"
										type="text"
										tabindex="0"
										class="block w-full rounded-md shadow-sm focus:ring-blue-500 sm:text-sm
											{parameterValidationErrors[parameter.id] ? 'border-red-300 focus:border-red-500 focus:ring-red-500' : 'border-gray-300 focus:border-blue-500'}"
										placeholder="Enter parameter name"
										value={editingParameterId === parameter.id ? pendingParameterName : parameter.name}
										on:input={(e) => handleParameterNameInput(e, parameter.id)}
										on:keydown={(e) => handleKeydown(e, 'parameter-name', parameter.id)}
										on:focus={() => startParameterNameEdit(parameter.id)}
										on:blur={() => commitParameterNameEdit(parameter.id)}
										aria-describedby={parameterValidationErrors[parameter.id] || parameterValidationWarnings[parameter.id] ? `param-validation-${parameter.id}` : undefined}
										aria-invalid={parameterValidationErrors[parameter.id] ? 'true' : 'false'}
									/>
									
									<!-- Parameter validation messages -->
									{#if parameterValidationErrors[parameter.id] || parameterValidationWarnings[parameter.id]}
										<div id="param-validation-{parameter.id}" class="mt-1 space-y-1" aria-live="polite">
											{#if parameterValidationErrors[parameter.id]}
												{#each parameterValidationErrors[parameter.id] as error}
													<p class="text-xs text-red-600" role="alert">{error}</p>
												{/each}
											{/if}
											{#if parameterValidationWarnings[parameter.id]}
												{#each parameterValidationWarnings[parameter.id] as warning}
													<p class="text-xs text-yellow-600">{warning}</p>
												{/each}
											{/if}
										</div>
									{/if}
								</div>
								<button
									class="rounded bg-red-100 px-3 py-1 text-xs text-red-700 transition-colors hover:bg-red-200 focus:bg-red-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 self-end"
									tabindex="0"
									title="Remove parameter (Ctrl+Delete)"
									aria-label="Remove parameter {parameter.name || 'unnamed'}"
									on:click={() => removeParameter(parameter.id)}
									on:keydown={(e) => handleKeydown(e, 'parameter-remove', parameter.id)}
								>
									Remove
								</button>
							</div>

							<!-- Variable Selection -->
							<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
								<!-- Variable Type Selection -->
								<div>
									<label for="var-type-{parameter.id}" class="block text-xs font-medium text-gray-700 mb-1">
										Variable Type
									</label>
									<select
										id="var-type-{parameter.id}"
										tabindex="0"
										class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 focus:outline-none focus:ring-2 focus:ring-offset-2 sm:text-sm"
										value={parameter.variableType}
										on:change={(e) => updateParameterVariable(parameter.id, '', e.target.value)}
										aria-label="Variable type for parameter {parameter.name || 'unnamed'}"
									>
										<option value="sessionVariable">Session Variable</option>
										<option value="flowProperty">Flow Property</option>
									</select>
								</div>

								<!-- Variable Selection -->
								<div>
									<label for="var-select-{parameter.id}" class="block text-xs font-medium text-gray-700 mb-1">
										Select Variable
									</label>
									<select
										id="var-select-{parameter.id}"
										tabindex="0"
										class="block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 focus:outline-none focus:ring-2 focus:ring-offset-2 sm:text-sm"
										value={parameter.variableReference}
										on:change={(e) => updateParameterVariable(parameter.id, e.target.value, parameter.variableType)}
										aria-label="Select variable for parameter {parameter.name || 'unnamed'}"
										aria-describedby="var-select-help-{parameter.id}"
									>
										<option value="">-- Select a variable --</option>
										{#if parameter.variableType === 'sessionVariable'}
											{#if sessionVariables.length === 0}
												<option disabled>No session variables available</option>
											{:else}
												{#each sessionVariables as variable (variable.id)}
													<option value={variable.id}>
														{variable.name} ({variable.type}, {variable.scope})
													</option>
												{/each}
											{/if}
										{:else}
											{#if flowProperties.length === 0}
												<option disabled>No flow properties available</option>
											{:else}
												{#each flowProperties as property (property.id)}
													<option value={property.id}>
														{property.name} ({property.type})
														{#if property.description} - {property.description}{/if}
													</option>
												{/each}
											{/if}
										{/if}
									</select>
									<p id="var-select-help-{parameter.id}" class="sr-only">
										{#if parameter.variableType === 'sessionVariable'}
											Choose from available session variables to pass to the function
										{:else}
											Choose from available flow properties to pass to the function
										{/if}
									</p>
								</div>
							</div>

							<!-- Selected Variable Display -->
							{#if parameter.variableReference}
								<div 
									class="rounded-md bg-blue-50 p-3" 
									role="status" 
									aria-label="Selected variable information"
								>
									<div class="flex items-start">
										<div class="flex-shrink-0">
											<svg class="h-4 w-4 text-blue-400" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
												<path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clip-rule="evenodd" />
											</svg>
										</div>
										<div class="ml-2">
											<p class="text-sm text-blue-800" id="selected-var-{parameter.id}">
												Selected: {getVariableDisplayName(parameter.variableReference, parameter.variableType)}
											</p>
											{#if parameter.variableType === 'sessionVariable'}
												{@const variable = sessionVariables.find(v => v.id === parameter.variableReference)}
												{#if variable && variable.description}
													<p class="text-xs text-blue-600 mt-1" aria-describedby="selected-var-{parameter.id}">{variable.description}</p>
												{/if}
											{:else}
												{@const property = flowProperties.find(p => p.id === parameter.variableReference)}
												{#if property && property.description}
													<p class="text-xs text-blue-600 mt-1" aria-describedby="selected-var-{parameter.id}">{property.description}</p>
												{/if}
											{/if}
										</div>
									</div>
								</div>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}
		
		<button
			bind:this={addParameterButton}
			class="w-full rounded-md border border-dashed border-gray-300 bg-white px-4 py-2 text-sm text-gray-600 transition-colors hover:border-gray-400 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
			tabindex="0"
			on:click={addParameter}
			on:keydown={(e) => handleKeydown(e, 'add-parameter')}
			aria-label="Add new payload parameter"
		>
			+ Add Parameter
		</button>
	</section>
</div>