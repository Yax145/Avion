import { el } from './dom';

export type StepKey = 'selecciona' | 'carrito' | 'pago' | 'confirm';

// Renders breadcrumb-like steps: Selecciona › Carrito › Pago › Confirmación
export function Steps(active: StepKey) {
    const steps = el('div', { class: 'steps', style: 'margin:-.25rem 0 .5rem;' });
    const mk = (label: string, isActive: boolean) => el('div', { class: 'step' + (isActive ? ' active' : '') }, [el('span', { class: 'dot' }), label]);
    steps.append(
        mk('Selecciona', active === 'selecciona'),
        el('span', { class: 'subtle' }, ['›']),
        mk('Carrito', active === 'carrito'),
        el('span', { class: 'subtle' }, ['›']),
        mk('Pago', active === 'pago'),
        el('span', { class: 'subtle' }, ['›']),
        mk('Confirmación', active === 'confirm')
    );
    return steps;
}
