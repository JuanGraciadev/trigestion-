<?php
session_start();
if (!isset($_SESSION['usuario']) || !in_array($_SESSION['usuario']['id_rol'], ['1', '2'])) {
    header("Location: ../usuarios/login.php");
    exit;
}

require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../models/DevolucionRetornables.php';

$database = new Database();
$db       = $database->conectar();
$devModel = new DevolucionRetornables($db);

$balances   = $devModel->obtenerBalancesClientes();
$historial  = $devModel->obtenerTodas();

// Calcular KPIs agregados
$totalEntregados = array_sum(array_column($balances, 'total_entregado'));
$totalDevueltos  = array_sum(array_column($balances, 'total_devuelto'));
$totalEnConsumo  = array_sum(array_column($balances, 'en_consumo'));

$titulo = "Retorno de Envases";
require_once __DIR__ . '/../layouts/header.php';
require_once __DIR__ . '/../layouts/sidebar.php';
?>

<!-- Background Elements -->
<div class="bg-blobs">
    <div class="blob-1"></div>
    <div class="blob-2"></div>
    <div class="blob-3"></div>
</div>

<?php if (isset($_SESSION['alert'])): ?>
<script>
    document.addEventListener('DOMContentLoaded', function() {
        Swal.fire({
            icon: '<?= htmlspecialchars($_SESSION['alert']['icon']) ?>',
            title: '<?= addslashes(htmlspecialchars($_SESSION['alert']['title'])) ?>',
            text:  '<?= addslashes(htmlspecialchars($_SESSION['alert']['text'])) ?>',
            confirmButtonColor: '#0ea5e9',
            confirmButtonText: '<i class="fas fa-check mr-2"></i>Entendido',
            customClass: { popup: 'rounded-[2rem] font-outfit' }
        });
    });
</script>
<?php unset($_SESSION['alert']); endif; ?>

<div class="space-y-10 font-outfit relative z-10 pb-12">

    <!-- ── Header ──────────────────────────────────────────────────────────── -->
    <div class="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 sm:gap-6 animate-fade-up">
        <div>
            <div class="inline-block px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-600 font-bold text-xs sm:text-sm mb-3 sm:mb-4 shadow-sm">
                <i class="fas fa-rotate-left mr-1.5"></i>Logística Inversa
            </div>
            <h1 class="text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-slate-800 tracking-tight leading-tight">
                Control de <br class="hidden sm:block"/>
                <span class="text-transparent bg-clip-text bg-gradient-to-r from-sky-500 to-indigo-600">Retornables</span>
            </h1>
            <p class="text-slate-500 mt-2 sm:mt-3 text-sm sm:text-base lg:text-lg font-medium max-w-xl">Supervisa envases entregados, en consumo con clientes y registra devoluciones a bodega.</p>
        </div>
        <button onclick="openModalReturn()"
            class="bg-gradient-to-r from-sky-500 to-indigo-600 text-white px-5 sm:px-8 py-3.5 sm:py-5 rounded-xl sm:rounded-[1.5rem] font-bold shadow-[0_10px_40px_rgba(14,165,233,0.4)] transition-all transform hover:-translate-y-2 hover:shadow-[0_15px_50px_rgba(99,102,241,0.5)] flex items-center gap-3 overflow-hidden relative group w-full sm:w-auto justify-center">
            <div class="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
            <div class="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 relative z-10 shrink-0">
                <i class="fas fa-arrow-down-left-and-arrow-up-right-to-center text-lg sm:text-xl"></i>
            </div>
            <div class="relative z-10 text-left">
                <div class="text-[10px] sm:text-xs text-white/80 uppercase tracking-wider font-bold">Operación</div>
                <div class="text-base sm:text-lg">Recibir Devolución</div>
            </div>
        </button>
    </div>

    <!-- ── KPI Cards ───────────────────────────────────────────────────────── -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 animate-fade-up delay-100">
        <!-- Entregados -->
        <div class="stat-card glass-card rounded-xl sm:rounded-[2rem] lg:rounded-[2.5rem] p-6 relative overflow-hidden group">
            <div class="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-sky-400 to-blue-500 opacity-10 rounded-full blur-[30px] group-hover:opacity-30 group-hover:scale-150 transition-all duration-700"></div>
            <div class="flex justify-between items-start mb-5 relative z-10">
                <div class="w-14 h-14 rounded-[1.2rem] bg-sky-50 flex items-center justify-center text-sky-600 text-2xl border border-white/80 shadow-[0_10px_30px_rgba(14,165,233,0.15)] transform group-hover:rotate-6 group-hover:scale-110 transition-all duration-500">
                    <i class="fas fa-truck-ramp-box"></i>
                </div>
            </div>
            <div class="relative z-10">
                <div class="text-4xl font-black text-slate-800 tracking-tighter mb-1"><?= number_format($totalEntregados) ?></div>
                <div class="text-slate-500 font-bold text-xs uppercase tracking-wider">Entregados a Clientes</div>
                <p class="text-[10px] text-slate-400 mt-1">Envases despachados en ventas</p>
            </div>
        </div>

        <!-- Devueltos -->
        <div class="stat-card glass-card rounded-xl sm:rounded-[2rem] lg:rounded-[2.5rem] p-6 relative overflow-hidden group">
            <div class="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-emerald-400 to-teal-500 opacity-10 rounded-full blur-[30px] group-hover:opacity-30 group-hover:scale-150 transition-all duration-700"></div>
            <div class="flex justify-between items-start mb-5 relative z-10">
                <div class="w-14 h-14 rounded-[1.2rem] bg-emerald-50 flex items-center justify-center text-emerald-600 text-2xl border border-white/80 shadow-[0_10px_30px_rgba(16,185,129,0.15)] transform group-hover:rotate-6 group-hover:scale-110 transition-all duration-500">
                    <i class="fas fa-rotate-left"></i>
                </div>
            </div>
            <div class="relative z-10">
                <div class="text-4xl font-black text-slate-800 tracking-tighter mb-1"><?= number_format($totalDevueltos) ?></div>
                <div class="text-slate-500 font-bold text-xs uppercase tracking-wider">Retornados a Bodega</div>
                <p class="text-[10px] text-slate-400 mt-1">Reingresados como Materia Prima</p>
            </div>
        </div>

        <!-- En Consumo -->
        <div class="stat-card glass-card rounded-xl sm:rounded-[2rem] lg:rounded-[2.5rem] p-6 relative overflow-hidden group">
            <div class="absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-amber-400 to-orange-500 opacity-10 rounded-full blur-[30px] group-hover:opacity-30 group-hover:scale-150 transition-all duration-700"></div>
            <div class="flex justify-between items-start mb-5 relative z-10">
                <div class="w-14 h-14 rounded-[1.2rem] bg-amber-50 flex items-center justify-center text-amber-600 text-2xl border border-white/80 shadow-[0_10px_30px_rgba(245,158,11,0.15)] transform group-hover:rotate-6 group-hover:scale-110 transition-all duration-500">
                    <i class="fas fa-hourglass-half"></i>
                </div>
            </div>
            <div class="relative z-10">
                <div class="text-4xl font-black text-slate-800 tracking-tighter mb-1"><?= number_format($totalEnConsumo) ?></div>
                <div class="text-slate-500 font-bold text-xs uppercase tracking-wider">En Consumo (Pendientes)</div>
                <p class="text-[10px] text-slate-400 mt-1">Envases en poder del cliente</p>
            </div>
        </div>
    </div>

    <!-- ── Tabla Saldos por Cliente ────────────────────────────────────────── -->
    <div class="glass-card rounded-[2.5rem] premium-shadow border border-slate-100 overflow-hidden animate-fade-up delay-200">
        <div class="p-8 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-white">
            <div>
                <h3 class="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <i class="fas fa-users text-indigo-500"></i> Balance de Envases por Cliente
                </h3>
                <p class="text-slate-500 text-sm mt-1">Saldo individual de botellones entregados y devueltos.</p>
            </div>
            <div class="relative w-72">
                <i class="fas fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                <input type="text" id="searchBalances" placeholder="Buscar cliente o producto..."
                       class="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-sky-500/10 focus:border-sky-400 outline-none transition-all text-sm font-medium shadow-sm">
            </div>
        </div>
        <div class="overflow-x-auto">
            <table class="w-full text-left" id="tablaBalances">
                <thead class="bg-slate-50/80 text-slate-500 uppercase text-[11px] font-black tracking-widest border-b border-slate-200">
                    <tr>
                        <th class="px-8 py-5">Cliente</th>
                        <th class="px-8 py-5">Producto Retornable</th>
                        <th class="px-8 py-5 text-center">Entregados</th>
                        <th class="px-8 py-5 text-center">Devueltos</th>
                        <th class="px-8 py-5 text-center">En Consumo</th>
                        <th class="px-8 py-5 text-center">Acción</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    <?php if (empty($balances)): ?>
                    <tr>
                        <td colspan="6" class="px-8 py-20 text-center">
                            <div class="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-300 text-2xl"><i class="fas fa-info-circle"></i></div>
                            <p class="text-slate-500 font-bold">No hay saldos pendientes registrados.</p>
                            <p class="text-slate-400 text-sm mt-1">Aparecerán cuando se entreguen pedidos de productos retornables.</p>
                        </td>
                    </tr>
                    <?php else: foreach ($balances as $b): ?>
                    <tr class="hover:bg-slate-50/50 transition-colors group balance-row" data-search="<?= strtolower(htmlspecialchars($b['cliente_nombre'] . ' ' . $b['producto_nombre'])) ?>">
                        <td class="px-8 py-5">
                            <div class="flex items-center gap-3">
                                <div class="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
                                    <?= strtoupper(substr($b['cliente_nombre'], 0, 1)) ?>
                                </div>
                                <div>
                                    <div class="font-bold text-slate-800 text-sm"><?= htmlspecialchars($b['cliente_nombre']) ?></div>
                                    <div class="text-[10px] text-slate-400 font-bold"><?= htmlspecialchars($b['cliente_documento'] ?? '') ?></div>
                                </div>
                            </div>
                        </td>
                        <td class="px-8 py-5 text-slate-700 font-semibold text-sm">
                            <?= htmlspecialchars($b['producto_nombre']) ?>
                        </td>
                        <td class="px-8 py-5 text-center text-slate-600 font-black font-mono">
                            <?= $b['total_entregado'] ?>
                        </td>
                        <td class="px-8 py-5 text-center text-emerald-600 font-black font-mono">
                            <?= $b['total_devuelto'] ?>
                        </td>
                        <td class="px-8 py-5 text-center">
                            <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-black font-mono shadow-sm
                                <?= $b['en_consumo'] > 0 ? 'bg-amber-100 text-amber-700 border border-amber-200' : 'bg-slate-100 text-slate-400 border border-slate-200' ?>">
                                <?= $b['en_consumo'] ?>
                            </span>
                        </td>
                        <td class="px-8 py-5 text-center">
                            <?php if ($b['en_consumo'] > 0): ?>
                            <button onclick="quickReturn(<?= htmlspecialchars(json_encode($b)) ?>)"
                                    class="px-4 py-2 bg-sky-50 text-sky-600 hover:bg-sky-500 hover:text-white border border-sky-200 rounded-xl text-xs font-bold transition-all transform active:scale-95 flex items-center gap-1.5 mx-auto">
                                <i class="fas fa-rotate-left"></i> Devolver
                            </button>
                            <?php else: ?>
                            <span class="text-xs font-bold text-slate-400 italic">Al día</span>
                            <?php endif; ?>
                        </td>
                    </tr>
                    <?php endforeach; endif; ?>
                </tbody>
            </table>
        </div>
    </div>

    <!-- ── Tabla Historial de Devoluciones ───────────────────────────────────── -->
    <div class="glass-card rounded-[2.5rem] premium-shadow border border-slate-100 overflow-hidden animate-fade-up delay-300">
        <div class="p-8 border-b border-slate-100 flex items-center justify-between">
            <div>
                <h3 class="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <i class="fas fa-clock-rotate-left text-emerald-500"></i> Historial de Devoluciones Recibidas
                </h3>
                <p class="text-slate-500 text-sm mt-1">Registro cronológico de retornos físicos.</p>
            </div>
            <span class="px-4 py-2 bg-emerald-100 text-emerald-700 text-sm font-bold rounded-full"><?= count($historial) ?> registros</span>
        </div>
        <div class="overflow-x-auto overflow-y-auto max-h-[400px] custom-scrollbar">
            <table class="w-full text-left" id="tablaHistorial">
                <thead class="bg-slate-50/50 text-slate-500 uppercase text-xs font-bold tracking-widest sticky top-0 z-10 shadow-sm">
                    <tr>
                        <th class="px-8 py-4">Fecha / Hora</th>
                        <th class="px-8 py-4">Cliente</th>
                        <th class="px-8 py-4">Producto</th>
                        <th class="px-8 py-4">Cantidad Recibida</th>
                        <th class="px-8 py-4">Bodega de Reingreso</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    <?php if (empty($historial)): ?>
                    <tr>
                        <td colspan="5" class="px-8 py-16 text-center">
                            <div class="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3 text-slate-300 text-2xl"><i class="fas fa-history"></i></div>
                            <p class="text-slate-400 font-semibold">Aún no se registran retornos.</p>
                        </td>
                    </tr>
                    <?php else: foreach ($historial as $h): ?>
                    <tr class="hover:bg-slate-50/50 transition-colors">
                        <td class="px-8 py-4 text-slate-600 text-sm">
                            <?= date('d/m/Y H:i', strtotime($h['fecha'])) ?>
                        </td>
                        <td class="px-8 py-4">
                            <div class="font-bold text-slate-800 text-sm"><?= htmlspecialchars($h['cliente_nombre'] ?? 'N/A') ?></div>
                            <div class="text-[10px] text-slate-400 font-bold"><?= htmlspecialchars($h['cliente_documento'] ?? '') ?></div>
                        </td>
                        <td class="px-8 py-4 text-slate-700 font-medium text-sm">
                            <?= htmlspecialchars($h['producto_nombre'] ?? 'N/A') ?>
                        </td>
                        <td class="px-8 py-4">
                            <span class="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 font-black px-3 py-1 rounded-full text-sm">
                                <i class="fas fa-plus text-[10px]"></i><?= $h['cantidad'] ?>
                            </span>
                        </td>
                        <td class="px-8 py-4">
                            <span class="text-slate-600 font-semibold flex items-center gap-2">
                                <i class="fas fa-warehouse text-slate-400"></i> <?= htmlspecialchars($h['bodega'] ?? 'Bodega Principal') ?>
                            </span>
                        </td>
                    </tr>
                    <?php endforeach; endif; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>

<!-- ══ MODAL REGISTRAR DEVOLUCIÓN ══ -->
<div id="modalReturn" class="fixed inset-0 bg-slate-900/50 backdrop-blur-sm hidden z-[100] flex items-center justify-center p-4 overflow-y-auto opacity-0 transition-opacity duration-300">
    <div class="glass-card rounded-[2.5rem] w-full max-w-lg overflow-hidden my-8 transform scale-95 transition-transform duration-300 border border-white shadow-2xl" id="modalReturnContent">
        
        <!-- Header -->
        <div class="p-8 overflow-hidden bg-gradient-to-r from-sky-500 to-indigo-600 text-white relative">
            <div class="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10"></div>
            <div class="absolute -top-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl"></div>
            <div class="relative z-10 flex justify-between items-center">
                <div class="flex items-center gap-4">
                    <div class="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center border border-white/30 text-white text-xl">
                        <i class="fas fa-rotate-left"></i>
                    </div>
                    <div>
                        <h3 class="text-2xl font-extrabold tracking-tight">Recibir Devolución</h3>
                        <p class="text-white/70 text-sm font-medium mt-0.5">Ingresar envases vacíos a Materia Prima</p>
                    </div>
                </div>
                <button type="button" onclick="closeModalReturn()" class="w-10 h-10 rounded-full bg-white/20 text-white hover:bg-white hover:text-rose-500 transition-all border border-white/30 flex items-center justify-center">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        </div>

        <!-- Formulario -->
        <form action="../../controllers/DevolucionController.php?accion=crear" method="POST" class="p-8 space-y-6">
            
            <!-- Selector Cliente -->
            <div class="space-y-2">
                <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Seleccionar Cliente</label>
                <div class="relative">
                    <span class="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400"><i class="fas fa-user text-sm"></i></span>
                    <i class="fas fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10 text-xs"></i>
                    <select id="modal_id_usuario" name="id_usuario" required onchange="onClientSelect()"
                            class="w-full pl-11 pr-9 py-3.5 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:ring-4 focus:ring-sky-500/10 focus:border-sky-400 outline-none transition-all font-medium text-slate-700 appearance-none cursor-pointer">
                        <option value="">Seleccione un cliente...</option>
                        <?php 
                        // Obtener clientes únicos con saldo > 0
                        $clientesUnicos = [];
                        foreach ($balances as $b) {
                            if ($b['en_consumo'] > 0) {
                                $clientesUnicos[$b['id_usuario']] = $b['cliente_nombre'] . " — " . ($b['cliente_documento'] ?? '');
                            }
                        }
                        foreach ($clientesUnicos as $cid => $cname):
                        ?>
                            <option value="<?= $cid ?>"><?= htmlspecialchars($cname) ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
            </div>

            <!-- Selector Producto -->
            <div class="space-y-2">
                <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Producto Envase</label>
                <div class="relative">
                    <span class="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400"><i class="fas fa-tint text-sm"></i></span>
                    <i class="fas fa-chevron-down absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10 text-xs"></i>
                    <select id="modal_id_producto" name="id_producto" required onchange="onProductSelect()"
                            class="w-full pl-11 pr-9 py-3.5 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:ring-4 focus:ring-sky-500/10 focus:border-sky-400 outline-none transition-all font-medium text-slate-700 appearance-none cursor-pointer">
                        <option value="">Primero seleccione un cliente...</option>
                    </select>
                </div>
            </div>

            <!-- Cantidad y Bodega -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <!-- Cantidad -->
                <div class="space-y-2">
                    <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Cantidad a Devolver</label>
                    <div class="relative">
                        <span class="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400 font-bold text-sm">#</span>
                        <input type="number" id="modal_cantidad" name="cantidad" required min="1" placeholder="Ej. 1"
                               class="w-full pl-8 pr-4 py-3.5 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:ring-4 focus:ring-sky-500/10 focus:border-sky-400 outline-none transition-all font-medium text-slate-700">
                    </div>
                    <p class="text-[10px] text-slate-400 font-semibold pl-1" id="max_qty_info"></p>
                </div>
                <!-- Bodega -->
                <div class="space-y-2">
                    <label class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Bodega Destino</label>
                    <div class="relative">
                        <span class="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400"><i class="fas fa-warehouse text-sm"></i></span>
                        <input type="text" name="bodega" value="Bodega Principal" required
                               class="w-full pl-11 pr-4 py-3.5 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:ring-4 focus:ring-sky-500/10 focus:border-sky-400 outline-none transition-all font-medium text-slate-700">
                    </div>
                </div>
            </div>

            <!-- Botones -->
            <div class="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" onclick="closeModalReturn()" class="px-6 py-3.5 rounded-xl text-slate-500 font-bold hover:bg-slate-100 transition-colors">Cancelar</button>
                <button type="submit" class="bg-gradient-to-r from-sky-500 to-indigo-600 text-white px-8 py-3.5 rounded-xl font-bold shadow-lg shadow-sky-500/30 transition-all transform active:scale-95 flex items-center gap-2">
                    <i class="fas fa-save"></i> Registrar Ingreso
                </button>
            </div>
        </form>
    </div>
</div>

<script>
// Balances en local JS para filtros interactivos y validaciones
const balancesJS = <?= json_encode($balances) ?>;

// Búsqueda en tiempo real
document.getElementById('searchBalances').addEventListener('input', function() {
    const query = this.value.toLowerCase();
    document.querySelectorAll('.balance-row').forEach(row => {
        row.style.display = row.dataset.search.includes(query) ? '' : 'none';
    });
});

// Modal control
function openModalReturn() {
    const modal   = document.getElementById('modalReturn');
    const content = document.getElementById('modalReturnContent');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    requestAnimationFrame(() => {
        modal.style.opacity = '1';
        content.style.transform = 'scale(1)';
    });
}

function closeModalReturn() {
    const modal   = document.getElementById('modalReturn');
    const content = document.getElementById('modalReturnContent');
    modal.style.opacity = '0';
    content.style.transform = 'scale(0.95)';
    setTimeout(() => {
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        modal.style.opacity = '';
        content.style.transform = '';
        
        // Reset form
        document.getElementById('modal_id_usuario').value = '';
        document.getElementById('modal_id_producto').innerHTML = '<option value="">Primero seleccione un cliente...</option>';
        document.getElementById('modal_cantidad').value = '';
        document.getElementById('modal_cantidad').removeAttribute('max');
        document.getElementById('max_qty_info').textContent = '';
    }, 300);
}

// Carga productos retornables con balance para el cliente seleccionado
function onClientSelect() {
    const id_usuario = document.getElementById('modal_id_usuario').value;
    const prodSelect = document.getElementById('modal_id_producto');
    
    prodSelect.innerHTML = '<option value="">Seleccione un producto...</option>';
    document.getElementById('modal_cantidad').value = '';
    document.getElementById('modal_cantidad').removeAttribute('max');
    document.getElementById('max_qty_info').textContent = '';
    
    if (!id_usuario) return;
    
    // Filtrar balances de este cliente
    const items = balancesJS.filter(b => b.id_usuario == id_usuario && b.en_consumo > 0);
    items.forEach(item => {
        const opt = document.createElement('option');
        opt.value = item.id_producto;
        opt.textContent = `${item.producto_nombre} (En consumo: ${item.en_consumo})`;
        prodSelect.appendChild(opt);
    });
}

// Configura el tope de cantidad para devolver
function onProductSelect() {
    const id_usuario = document.getElementById('modal_id_usuario').value;
    const id_producto = document.getElementById('modal_id_producto').value;
    const inputQty = document.getElementById('modal_cantidad');
    const infoText = document.getElementById('max_qty_info');
    
    if (!id_usuario || !id_producto) {
        inputQty.removeAttribute('max');
        infoText.textContent = '';
        return;
    }
    
    const matched = balancesJS.find(b => b.id_usuario == id_usuario && b.id_producto == id_producto);
    if (matched) {
        inputQty.setAttribute('max', matched.en_consumo);
        infoText.textContent = `Máximo permitido: ${matched.en_consumo} unidades`;
    }
}

// Acción de retorno rápido desde la tabla
function quickReturn(b) {
    openModalReturn();
    document.getElementById('modal_id_usuario').value = b.id_usuario;
    
    // Simular el cambio de cliente
    onClientSelect();
    
    document.getElementById('modal_id_producto').value = b.id_producto;
    onProductSelect();
    
    // Pre-cargar la cantidad con el máximo disponible
    document.getElementById('modal_cantidad').value = b.en_consumo;
}

// Cerrar al clickear fuera
window.addEventListener('click', function(e) {
    if (e.target.id === 'modalReturn') {
        closeModalReturn();
    }
});
</script>

<?php require_once __DIR__ . '/../layouts/footer.php'; ?>
