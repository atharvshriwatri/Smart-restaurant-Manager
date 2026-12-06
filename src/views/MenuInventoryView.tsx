import React, { useMemo, useState } from 'react';
import {
  Edit3,
  FolderPlus,
  Minus,
  PackageCheck,
  Plus,
  Search,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { useDemo } from '../context/DemoContext';
import { DietaryType, MenuItem } from '../types/restaurant';
import { formatCurrency } from '../utils/formatters';

export function MenuInventoryView() {
  const {
    state,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    adjustStock,
    restockLowItems,
    addCategory,
    deleteCategory,
    pushToast,
  } = useDemo();

  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');

  // Add/Edit Dish Modal state
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [showDishForm, setShowDishForm] = useState(false);
  const [dishName, setDishName] = useState('');
  const [dishCat, setDishCat] = useState(state.categories[0]?.id || '');
  const [dishPrice, setDishPrice] = useState('480');
  const [dishDietary, setDishDietary] = useState<DietaryType>('veg');
  const [dishPrep, setDishPrep] = useState('15');
  const [dishStock, setDishStock] = useState('20');
  const [dishDesc, setDishDesc] = useState('');

  // Add Category state
  const [showCatForm, setShowCatForm] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catColor, setCatColor] = useState('#EA6A50');

  const openNewDish = () => {
    setEditingItem(null);
    setDishName('');
    setDishCat(state.categories[0]?.id || '');
    setDishPrice('480');
    setDishDietary('veg');
    setDishPrep('15');
    setDishStock('20');
    setDishDesc('');
    setShowDishForm(true);
  };

  const openEditDish = (item: MenuItem) => {
    setEditingItem(item);
    setDishName(item.name);
    setDishCat(item.categoryId);
    setDishPrice(String(item.price));
    setDishDietary(item.dietary);
    setDishPrep(String(item.prepMinutes));
    setDishStock(String(item.stock));
    setDishDesc(item.description);
    setShowDishForm(true);
  };

  const handleSaveDish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishName.trim()) return;
    const stockNum = Math.max(0, Number(dishStock) || 0);
    const payload = {
      name: dishName.trim(),
      categoryId: dishCat || state.categories[0]?.id || 'cat-mains',
      price: Math.max(10, Number(dishPrice) || 100),
      dietary: dishDietary,
      prepMinutes: Math.max(1, Number(dishPrep) || 12),
      stock: stockNum,
      lowStockThreshold: 5,
      available: stockNum > 0,
      description: dishDesc.trim() || 'House signature preparation.',
    };

    if (editingItem) {
      updateMenuItem(editingItem.id, payload);
      pushToast('Dish updated', payload.name);
    } else {
      addMenuItem(payload);
    }
    setShowDishForm(false);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    addCategory({
      name: catName.trim(),
      description: catDesc.trim() || 'Seasonal menu category',
      accentHex: catColor,
    });
    setCatName('');
    setCatDesc('');
    setShowCatForm(false);
  };

  const filteredItems = useMemo(() => {
    return state.menuItems.filter((m) => {
      if (categoryFilter !== 'all' && m.categoryId !== categoryFilter) return false;
      if (stockFilter === 'low' && m.stock > m.lowStockThreshold) return false;
      if (stockFilter === 'out' && m.stock > 0 && m.available) return false;
      if (search.trim() && !m.name.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    });
  }, [state.menuItems, categoryFilter, stockFilter, search]);

  const lowStockCount = state.menuItems.filter((m) => m.stock <= m.lowStockThreshold).length;

  return (
    <div className="space-y-6">
      {/* Top Action & Filter Bar */}
      <div className="bg-white border border-[#E8E2D8] rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes..."
                className="w-full pl-8 pr-3 py-2 text-xs rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#EA6A50]"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F4F0EA] rounded-xl">
              {([
                { id: 'all', label: 'All Items' },
                { id: 'low', label: `Low Stock (${lowStockCount})` },
                { id: 'out', label: 'Unavailable' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStockFilter(tab.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                    stockFilter === tab.id
                      ? 'bg-white text-[#1C1917] shadow-sm'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={restockLowItems}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E8E2D8] bg-white hover:border-[#15803D] text-xs font-semibold text-[#1C1917] cursor-pointer whitespace-nowrap"
            >
              <PackageCheck className="w-3.5 h-3.5 text-[#15803D]" />
              Restock Low Items
            </button>
            <button
              type="button"
              onClick={() => setShowCatForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E8E2D8] bg-white hover:border-[#EA6A50] text-xs font-semibold text-[#1C1917] cursor-pointer whitespace-nowrap"
            >
              <FolderPlus className="w-3.5 h-3.5 text-[#EA6A50]" />
              Add Category
            </button>
            <button
              type="button"
              onClick={openNewDish}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EA6A50] hover:bg-[#D8553B] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Dish
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
              categoryFilter === 'all'
                ? 'bg-[#1C1917] text-white'
                : 'bg-[#F4F0EA] text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            All Categories ({state.menuItems.length})
          </button>
          {state.categories.map((cat) => {
            const count = state.menuItems.filter((m) => m.categoryId === cat.id).length;
            return (
              <div key={cat.id} className="inline-flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                    categoryFilter === cat.id
                      ? 'bg-[#1C1917] text-white'
                      : 'bg-[#F4F0EA] text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {cat.name} ({count})
                </button>
                {count === 0 && (
                  <button
                    type="button"
                    onClick={() => deleteCategory(cat.id)}
                    className="ml-1 text-[#78716C] hover:text-[#DC2626] p-1 cursor-pointer"
                    title="Delete empty category"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Inline Add Category Form */}
        {showCatForm && (
          <form
            onSubmit={handleSaveCategory}
            className="p-4 rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-4">
              <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                Category Name
              </label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="e.g., Chef Specials"
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E8E2D8] bg-white"
              />
            </div>
            <div className="sm:col-span-5">
              <label className="block text-[11px] font-medium text-[#57534E] mb-1">
                Description
              </label>
              <input
                type="text"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                placeholder="Short subtitle for menu..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-[#E8E2D8] bg-white"
              />
            </div>
            <div className="sm:col-span-1">
              <label className="block text-[11px] font-medium text-[#57534E] mb-1">Color</label>
              <input
                type="color"
                value={catColor}
                onChange={(e) => setCatColor(e.target.value)}
                className="w-full h-8 rounded-lg border border-[#E8E2D8] bg-white cursor-pointer"
              />
            </div>
            <div className="sm:col-span-2 flex gap-2">
              <button
                type="submit"
                className="flex-1 py-2 rounded-lg bg-[#EA6A50] text-white text-xs font-semibold hover:bg-[#D8553B] cursor-pointer"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setShowCatForm(false)}
                className="px-2.5 py-2 rounded-lg border border-[#E8E2D8] bg-white text-xs text-[#57534E] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Dish Inventory Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredItems.map((item) => {
          const cat = state.categories.find((c) => c.id === item.categoryId);
          const isLow = item.stock <= item.lowStockThreshold && item.stock > 0;
          const isOut = item.stock === 0 || !item.available;

          return (
            <div
              key={item.id}
              className="bg-white border border-[#E8E2D8] rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                {item.image ? (
                  <div className="h-36 w-full bg-[#F4F0EA] overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="h-24 w-full bg-[#FAF8F5] border-b border-[#E8E2D8] px-4 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-white"
                        style={{ backgroundColor: cat?.accentHex || '#EA6A50' }}
                      >
                        <Utensils className="w-4 h-4" />
                      </div>
                      <span className="text-xs font-medium text-[#78716C]">
                        {cat?.name || 'Menu Item'}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-[#78716C]">
                      {item.dietary.toUpperCase()}
                    </span>
                  </div>
                )}

                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-sm font-bold text-[#1C1917] leading-snug">
                        {item.name}
                      </h3>
                      <div className="text-[11px] text-[#78716C]">
                        {cat?.name} · {item.dietary.toUpperCase()} · {item.prepMinutes}m prep
                      </div>
                    </div>
                    <span className="font-mono text-sm font-bold text-[#1C1917] tabular-nums shrink-0">
                      {formatCurrency(item.price)}
                    </span>
                  </div>
                  <p className="text-xs text-[#57534E] line-clamp-2">{item.description}</p>
                </div>
              </div>

              {/* Inventory & Availability Controls */}
              <div className="px-4 py-3 border-t border-[#F4F0EA] bg-[#FAF8F5]/60 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs">
                    <span className="text-[#78716C]">Stock: </span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        item.stock === 0
                          ? 'text-[#DC2626]'
                          : isLow
                          ? 'text-[#B45309]'
                          : 'text-[#15803D]'
                      }`}
                    >
                      {item.stock} units
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => adjustStock(item.id, -1)}
                      className="w-7 h-7 rounded-lg border border-[#E8E2D8] bg-white hover:border-[#EA6A50] flex items-center justify-center text-[#1C1917] cursor-pointer"
                      aria-label={`Decrease stock for ${item.name}`}
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustStock(item.id, 5)}
                      className="px-2 h-7 rounded-lg border border-[#E8E2D8] bg-white hover:border-[#EA6A50] text-[11px] font-mono font-semibold text-[#1C1917] cursor-pointer"
                    >
                      +5
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustStock(item.id, 10)}
                      className="px-2 h-7 rounded-lg border border-[#E8E2D8] bg-white hover:border-[#EA6A50] text-[11px] font-mono font-semibold text-[#1C1917] cursor-pointer"
                    >
                      +10
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E8E2D8]">
                  <button
                    type="button"
                    onClick={() => updateMenuItem(item.id, { available: !item.available })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                      !isOut
                        ? 'bg-[#ECFDF5] text-[#15803D] hover:bg-[#D1FAE5]'
                        : 'bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2]'
                    }`}
                  >
                    {!isOut ? 'Active on Menu' : 'Paused / Out'}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditDish(item)}
                      className="p-1.5 rounded-lg text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFEAE2] cursor-pointer"
                      aria-label={`Edit ${item.name}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMenuItem(item.id)}
                      className="p-1.5 rounded-lg text-[#57534E] hover:text-[#DC2626] hover:bg-[#FEF2F2] cursor-pointer"
                      aria-label={`Delete ${item.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Dish Modal */}
      {showDishForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveDish}
            className="bg-white border border-[#E8E2D8] rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[#E8E2D8] pb-3">
              <h3 className="font-display text-base font-bold text-[#1C1917]">
                {editingItem ? `Edit ${editingItem.name}` : 'Add New Menu Dish'}
              </h3>
              <button
                type="button"
                onClick={() => setShowDishForm(false)}
                className="p-1.5 rounded-lg text-[#78716C] hover:text-[#1C1917]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#57534E] mb-1">Dish Name</label>
                <input
                  type="text"
                  required
                  value={dishName}
                  onChange={(e) => setDishName(e.target.value)}
                  placeholder="e.g., Charred Asparagus Flatbread"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#EA6A50]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">Category</label>
                <select
                  value={dishCat}
                  onChange={(e) => setDishCat(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
                >
                  {state.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">Price (₹)</label>
                <input
                  type="number"
                  min={10}
                  required
                  value={dishPrice}
                  onChange={(e) => setDishPrice(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#57534E] mb-1">Dietary</label>
                <select
                  value={dishDietary}
                  onChange={(e) => setDishDietary(e.target.value as DietaryType)}
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
                >
                  <option value="veg">Vegetarian</option>
                  <option value="non-veg">Non-Vegetarian</option>
                  <option value="vegan">Vegan</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-[#57534E] mb-1">Prep (m)</label>
                  <input
                    type="number"
                    min={1}
                    value={dishPrep}
                    onChange={(e) => setDishPrep(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#57534E] mb-1">Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={dishStock}
                    onChange={(e) => setDishStock(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono rounded-xl border border-[#E8E2D8] bg-[#FAF8F5]"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#57534E] mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={dishDesc}
                  onChange={(e) => setDishDesc(e.target.value)}
                  placeholder="Ingredients and tasting notes..."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-[#E8E2D8] bg-[#FAF8F5] focus:bg-white focus:outline-none focus:border-[#EA6A50]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#E8E2D8]">
              <button
                type="button"
                onClick={() => setShowDishForm(false)}
                className="px-4 py-2 rounded-xl border border-[#E8E2D8] text-xs font-semibold text-[#57534E] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#EA6A50] hover:bg-[#D8553B] text-white text-xs font-semibold cursor-pointer"
              >
                {editingItem ? 'Save Changes' : 'Create Dish'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
