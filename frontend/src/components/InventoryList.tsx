// Lista productos y cantidades
import { useState, useMemo } from 'react';
import { useStore } from '../store';
import { Product } from '../types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Pencil, Package, AlertTriangle, ArrowUpDown, TrendingDown, DollarSign, Archive, Download, Plus, Minus, Tags, PackagePlus, ArrowUpRight, PackageSearch } from 'lucide-react';
import { StatCard, Panel, Pill, SearchInput, EmptyState } from '@/components/ui/kit';
import { cn } from '@/lib/utils';

type SortConfig = { key: keyof Product | null; direction: 'asc' | 'desc' };

export function InventoryList({ onEdit, onAdd, onManageCategories }: {
  onEdit: (product: Product) => void
  onAdd: () => void
  onManageCategories: () => void
}) {
  const { state, updateProduct } = useStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: null, direction: 'asc' });

  // Compute KPIs
  const totalItems = state.inventory.length;
  const totalValue = state.inventory.reduce((acc, item) => acc + (item.cost * item.quantity), 0);
  const totalPotentialRevenue = state.inventory.reduce((acc, item) => acc + (item.price * item.quantity), 0);
  const lowStockCount = state.inventory.filter(i => i.quantity > 0 && i.quantity <= state.config.stockMinimo).length;
  const outOfStockCount = state.inventory.filter(i => i.quantity <= 0).length;

  const handleSort = (key: keyof Product) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc';
    setSortConfig({ key, direction });
  };

  const categories = useMemo(() => {
    const cats = new Set(state.inventory.map(i => i.category).filter(Boolean) as string[]);
    return Array.from(cats);
  }, [state.inventory]);

  const filteredAndSortedInventory = useMemo(() => {
    let filtered = state.inventory.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });

    if (sortConfig.key) {
      filtered.sort((a, b) => {
        const valA = a[sortConfig.key!];
        const valB = b[sortConfig.key!];
        if (valA == null) return sortConfig.direction === 'asc' ? 1 : -1;
        if (valB == null) return sortConfig.direction === 'asc' ? -1 : 1;

        if (valA < valB) return sortConfig.direction === 'asc' ? -1 : 1;
        if (valA > valB) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }
    return filtered;
  }, [state.inventory, searchTerm, categoryFilter, sortConfig]);

  const handleExportCSV = () => {
    const headers = ['Nombre', 'Categoría', 'Costo', 'Precio Venta', 'Stock', 'Vencimiento'];
    const rows = filteredAndSortedInventory.map(i => [
      i.name, i.category || '', i.cost, i.price, i.quantity, i.expiryDate || ''
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(','), ...rows.map(e => e.join(','))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "inventario.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleQuickStock = (product: Product, change: number) => {
    const newQuantity = Math.max(0, product.quantity + change);
    updateProduct({ ...product, quantity: newQuantity }, `Stock de ${product.name}: ${newQuantity} u`);
  };

  const getMargin = (cost: number, price: number) => {
    if (cost <= 0) return 100;
    return (((price - cost) / price) * 100).toFixed(1);
  };

  const SortHead = ({ label, k, className, center }: { label: string; k: keyof Product; className?: string; center?: boolean }) => (
    <TableHead className={cn('cursor-pointer select-none hover:text-foreground', className)} onClick={() => handleSort(k)}>
      <div className={cn('flex items-center gap-1.5', center && 'justify-center')}>
        {label} <ArrowUpDown className={cn('size-3', sortConfig.key === k ? 'text-primary' : 'opacity-50')} />
      </div>
    </TableHead>
  );

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Total Productos" value={totalItems} icon={<Package />} tone="primary" hint="Registrados en el sistema" />
        <StatCard
          label="Valor Inventario (Costo)"
          value={`$${totalValue.toLocaleString('es-CO')}`}
          icon={<DollarSign />}
          tone="success"
          hint={
            <span className="inline-flex items-center gap-1 font-semibold text-success">
              <ArrowUpRight className="size-3.5" /> Retorno Proy: ${(totalPotentialRevenue - totalValue).toLocaleString('es-CO')}
            </span>
          }
        />
        <StatCard label="Por Agotarse" value={lowStockCount} icon={<TrendingDown />} tone="warning" valueClassName="text-warning" hint={'Productos con ' + state.config.stockMinimo + ' o menos uds'} />
        <StatCard label="Agotados" value={outOfStockCount} icon={<Archive />} tone="danger" valueClassName="text-destructive" hint="Requieren reabastecimiento" />
      </div>

      {/* Tabla principal */}
      <Panel
        title="Inventario de Tienda"
        description="Visualiza, filtra y gestiona el stock de tus productos de forma rápida."
        icon={<Package />}
        headerClassName="xl:flex-row xl:items-center lg:flex-col lg:items-stretch"
        bodyClassName="p-0 sm:p-0"
        actions={
          <>
            <SearchInput
              wrapperClassName="w-full sm:w-64"
              placeholder="Buscar productos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Select value={categoryFilter} onValueChange={setCategoryFilter} items={{ all: 'Todas', ...Object.fromEntries(categories.map(c => [c, c])) }}>
              <SelectTrigger className="w-full sm:w-44">
                <SelectValue placeholder="Categoría" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                {categories.map(c => (
                  <SelectItem key={c} value={c}>{c}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" className="h-11 w-full sm:w-auto" onClick={handleExportCSV} title="Exportar a CSV">
              <Download /> <span className="sm:hidden 2xl:inline">Exportar</span>
            </Button>
            <Button variant="outline" className="h-11 w-full sm:w-auto" onClick={onManageCategories} title="Categorías">
              <Tags /> <span className="sm:hidden 2xl:inline">Categorías</span>
            </Button>
            <Button className="h-11 w-full sm:w-auto" onClick={onAdd}>
              <PackagePlus /> Nuevo Producto
            </Button>
          </>
        }
      >
        <div className="overflow-x-auto border-t border-border">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <SortHead label="Producto" k="name" className="pl-6" />
                <TableHead>Categoría</TableHead>
                <SortHead label="Precio Compra" k="cost" />
                <SortHead label="Precio Venta" k="price" />
                <TableHead className="text-center">Margen</TableHead>
                <SortHead label="Stock" k="quantity" center className="text-center" />
                <TableHead className="pr-6 text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSortedInventory.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={7}>
                    <EmptyState icon={<PackageSearch />}>No se encontraron productos con estos filtros.</EmptyState>
                  </TableCell>
                </TableRow>
              ) : (
                filteredAndSortedInventory.map((item) => {
                  const margin = Number(getMargin(item.cost, item.price));
                  const isExpiringSoon = item.expiryDate && new Date(item.expiryDate) < new Date(Date.now() + state.config.diasAlertaVencimiento * 24 * 60 * 60 * 1000);

                  return (
                  <TableRow key={item.id}>
                    <TableCell className="py-4 pl-6">
                      <div className="flex items-center gap-3">
                        {item.imagen ? (
                          <img src={item.imagen} alt={item.name} className="hidden size-11 shrink-0 rounded-2xl object-cover ring-1 ring-border sm:block" />
                        ) : (
                        <div className="hidden size-11 shrink-0 items-center justify-center rounded-2xl bg-muted text-xl sm:flex">
                          {item.category?.toLowerCase() === 'lácteos' ? '🥛' :
                           item.category?.toLowerCase() === 'gaseosas' ? '🥤' :
                           item.category?.toLowerCase() === 'panadería' ? '🥐' :
                           item.category?.toLowerCase() === 'aseo' ? '🧼' :
                           '📦'}
                        </div>
                        )}
                        <div className="flex flex-col gap-1.5">
                          <span className="text-[15px] font-bold">{item.name}</span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.quantity <= 0 ? (
                              <Pill tone="danger" className="h-5 px-2 text-[10px] tracking-wider uppercase">Agotado</Pill>
                            ) : item.quantity <= state.config.stockMinimo ? (
                              <Pill tone="warning" className="h-5 px-2 text-[10px] tracking-wider uppercase">Bajo Stock</Pill>
                            ) : null}
                            {isExpiringSoon && (
                              <Pill tone="warning" className="h-5 px-2 text-[10px] tracking-wider uppercase">
                                <AlertTriangle /> Expira Pronto
                              </Pill>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      {item.category ? (
                         <Pill tone="neutral">{item.category}</Pill>
                      ): (
                         <span className="text-xs italic text-muted-foreground">Genérica</span>
                      )}
                    </TableCell>
                    <TableCell className="font-semibold text-muted-foreground tabular-nums">
                      ${Number(item.cost).toLocaleString('es-CO')}
                    </TableCell>
                    <TableCell className="font-heading font-black text-primary tabular-nums">
                      ${Number(item.price).toLocaleString('es-CO')}
                    </TableCell>
                    <TableCell className="text-center">
                      <Pill tone={margin >= 30 ? 'success' : margin >= 15 ? 'warning' : 'danger'} className="tabular-nums">
                        {margin}%
                      </Pill>
                    </TableCell>
                    <TableCell>
                      <div className="mx-auto flex w-fit items-center gap-1 rounded-full bg-muted/60 p-1">
                         <Button
                           size="icon-sm"
                           variant="ghost"
                           className="bg-card hover:bg-destructive/10 hover:text-destructive"
                           onClick={() => handleQuickStock(item, -1)}
                         >
                           <Minus />
                         </Button>
                         <span className={cn(
                            'w-9 text-center font-heading text-base font-black tabular-nums',
                            item.quantity <= 0 ? 'text-destructive' :
                            item.quantity <= state.config.stockMinimo ? 'text-warning' : 'text-foreground'
                          )}>
                            {item.quantity}
                         </span>
                         <Button
                           size="icon-sm"
                           variant="ghost"
                           className="bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
                           onClick={() => handleQuickStock(item, 1)}
                         >
                           <Plus />
                         </Button>
                      </div>
                    </TableCell>
                    <TableCell className="pr-6 text-right">
                      <Button variant="outline" size="sm" onClick={() => onEdit(item)}>
                        <Pencil />
                        <span className="hidden sm:inline">Editar</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                )})
              )}
            </TableBody>
          </Table>
        </div>
      </Panel>
    </div>
  );
}
