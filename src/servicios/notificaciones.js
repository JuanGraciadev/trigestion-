/**
 * Sistema centralizado de notificaciones y confirmaciones para Trigestion.
 * Reemplaza completamente los alert() y confirm() nativos del navegador por SweetAlert2
 * con diseño moderno, elegante y acorde a la identidad visual de la aplicación.
 */

const swalBaseConfig = {
  customClass: {
    popup: 'rounded-[1.75rem] shadow-2xl border border-slate-100 font-outfit p-6',
    title: 'font-black text-slate-800 text-xl tracking-tight',
    htmlContainer: 'text-sm text-slate-500 font-medium leading-relaxed',
    confirmButton: 'px-5 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all',
    cancelButton: 'px-5 py-2.5 rounded-xl font-bold text-sm bg-slate-100 text-slate-600 hover:bg-slate-200 transition-all mr-2',
  },
  buttonsStyling: true,
};

/**
 * Muestra un diálogo de confirmación moderno.
 * Reemplaza a window.confirm()
 * @returns {Promise<boolean>} Resuelve true si el usuario confirma, false en caso contrario.
 */
export async function confirmarAccion({
  titulo = '¿Estás seguro?',
  texto = 'Esta acción no se puede deshacer.',
  icono = 'warning',
  textoConfirmar = 'Sí, continuar',
  textoCancelar = 'Cancelar',
  colorConfirmar = '#0ea5e9', // Sky por defecto
  colorCancelar = '#94a3b8',
  esPeligroso = false,
}) {
  if (typeof window !== 'undefined' && window.Swal) {
    const result = await window.Swal.fire({
      ...swalBaseConfig,
      title: titulo,
      text: texto,
      icon: icono,
      showCancelButton: true,
      confirmButtonText: textoConfirmar,
      cancelButtonText: textoCancelar,
      confirmButtonColor: esPeligroso ? '#e11d48' : colorConfirmar,
      cancelButtonColor: colorCancelar,
      reverseButtons: true,
    });
    return result.isConfirmed;
  }
  // Fallback seguro si SweetAlert aún no hubiera cargado
  return window.confirm(`${titulo}\n${texto}`);
}

/**
 * Alerta de Éxito
 */
export function alertaExito(titulo = '¡Operación Exitosa!', texto = '') {
  if (typeof window !== 'undefined' && window.Swal) {
    return window.Swal.fire({
      ...swalBaseConfig,
      icon: 'success',
      title: titulo,
      text: texto,
      confirmButtonColor: '#10b981',
      confirmButtonText: 'Aceptar',
    });
  }
  console.log('Éxito:', titulo, texto);
}

/**
 * Alerta de Error
 */
export function alertaError(titulo = 'Ha ocurrido un problema', texto = '') {
  if (typeof window !== 'undefined' && window.Swal) {
    return window.Swal.fire({
      ...swalBaseConfig,
      icon: 'error',
      title: titulo,
      text: texto || 'Por favor, intenta nuevamente o contacta al administrador.',
      confirmButtonColor: '#e11d48',
      confirmButtonText: 'Entendido',
    });
  }
  console.error('Error:', titulo, texto);
}

/**
 * Alerta de Advertencia
 */
export function alertaAdvertencia(titulo = 'Atención', texto = '') {
  if (typeof window !== 'undefined' && window.Swal) {
    return window.Swal.fire({
      ...swalBaseConfig,
      icon: 'warning',
      title: titulo,
      text: texto,
      confirmButtonColor: '#f59e0b',
      confirmButtonText: 'De acuerdo',
    });
  }
  console.warn('Advertencia:', titulo, texto);
}

/**
 * Alerta Informativa
 */
export function alertaInfo(titulo = 'Información', texto = '') {
  if (typeof window !== 'undefined' && window.Swal) {
    return window.Swal.fire({
      ...swalBaseConfig,
      icon: 'info',
      title: titulo,
      text: texto,
      confirmButtonColor: '#0ea5e9',
      confirmButtonText: 'Entendido',
    });
  }
  console.info('Info:', titulo, texto);
}

/**
 * Toast rápido en la esquina superior derecha
 */
export function toastExito(mensaje) {
  if (typeof window !== 'undefined' && window.Swal) {
    const Toast = window.Swal.mixin({
      toast: true,
      position: 'top-end',
      showConfirmButton: false,
      timer: 3000,
      timerProgressBar: true,
      didOpen: (toast) => {
        toast.addEventListener('mouseenter', window.Swal.stopTimer);
        toast.addEventListener('mouseleave', window.Swal.resumeTimer);
      },
    });

    return Toast.fire({
      icon: 'success',
      title: mensaje,
    });
  }
}
