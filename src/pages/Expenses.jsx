import { useEffect, useMemo, useState } from "react";
import DataTable from "../components/common/DataTable";
import PageHeader from "../components/layout/PageHeader";
import { inventoryApi } from "../api/inventoryApi";
import {
  formatDate,
  formatMoney,
  formatNumber,
  localDateInput,
} from "../utils/formatters";

export default function Expenses({
  expenseCategories = [],
  expenses = [],
  runAction,
  createExpenseCategory,
  createExpense,
}) {
  const [categoryId, setCategoryId] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [amount, setAmount] = useState("0");
  const [description, setDescription] = useState("");
  const [spentAt, setSpentAt] = useState(localDateInput());
  const [selectedDate, setSelectedDate] = useState(localDateInput());
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [dailyExpenses, setDailyExpenses] = useState([]);
  const [loadingExpenses, setLoadingExpenses] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);

  useEffect(() => {
    if (!expenseCategories.length) {
      setCategoryId("");
      return;
    }

    if (!categoryId || !expenseCategories.some((category) => category.id === categoryId)) {
      setCategoryId(expenseCategories[0].id);
    }
  }, [expenseCategories, categoryId]);

  useEffect(() => {
    const fetchDailyExpenses = async () => {
      try {
        setLoadingExpenses(true);
        const rows = await inventoryApi.getExpenses({
          date: selectedDate,
          categoryId: selectedCategory === "all" ? undefined : selectedCategory,
        });
        setDailyExpenses(rows || []);
      } catch (error) {
        console.error("Failed to fetch expenses for this date:", error);
        setDailyExpenses([]);
      } finally {
        setLoadingExpenses(false);
      }
    };

    fetchDailyExpenses();
  }, [selectedDate, selectedCategory]);

  const dailyTotal = useMemo(
    () =>
      dailyExpenses.reduce(
        (sum, expense) => sum + Number(expense.amount || 0),
        0
      ),
    [dailyExpenses]
  );

  const filtered = useMemo(
    () =>
      dailyExpenses.filter((entry) =>
        (entry.category?.name || "")
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        (entry.description || "")
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [dailyExpenses, search]
  );

  const submitCategory = async (event) => {
    event.preventDefault();
    if (!newCategoryName.trim()) {
      window.alert("Enter a category name.");
      return;
    }

    setSavingCategory(true);
    const ok = await runAction(
      () => createExpenseCategory({ name: newCategoryName.trim() }),
      "Expense category created successfully"
    );
    setSavingCategory(false);

    if (ok) {
      setNewCategoryName("");
    }
  };

  const submitExpense = async (event) => {
    event.preventDefault();

    if (!categoryId) {
      window.alert("Select an expense category.");
      return;
    }

    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      window.alert("Enter a valid expense amount greater than zero.");
      return;
    }

    setSavingExpense(true);
    const ok = await runAction(
      () =>
        createExpense({
          categoryId,
          amount: Number(amount),
          description: description.trim() || undefined,
          spentAt: new Date(`${spentAt}T12:00:00`).toISOString(),
        }),
      "Expense recorded successfully"
    );
    setSavingExpense(false);

    if (ok) {
      setAmount("0");
      setDescription("");
      setSpentAt(localDateInput());
      setSelectedDate(localDateInput());
    }
  };

  const columns = [
    {
      key: "category",
      label: "Category",
      render: (expense) => (
        <span className="fw-semibold">{expense.category?.name || "Uncategorized"}</span>
      ),
    },
    {
      key: "description",
      label: "Description",
      render: (expense) => expense.description || <span className="text-body-secondary">—</span>,
    },
    {
      key: "spentAt",
      label: "Date",
      render: (expense) => formatDate(expense.spentAt),
    },
    {
      key: "amount",
      label: "Amount",
      render: (expense) => (
        <span className="fw-semibold text-primary">{formatMoney(expense.amount)}</span>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Daily expenses"
        description="Track day-to-day business expenses by category and review them in reports."
      />

      <section className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3 p-md-4">
          <h2 className="h6 fw-semibold mb-3">Create expense category</h2>
          <form onSubmit={submitCategory} className="row g-3 align-items-end">
            <div className="col-12 col-md-8">
              <label className="form-label">Category name</label>
              <input
                className="form-control"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="e.g. Electricity, Transport, Rent"
              />
            </div>
            <div className="col-12 col-md-4 d-grid">
              <button className="btn btn-outline-primary" disabled={savingCategory}>
                {savingCategory ? "Saving…" : "Add category"}
              </button>
            </div>
          </form>
        </div>
      </section>

      <section className="card border-0 shadow-sm mb-4">
        <div className="card-body p-3 p-md-4">
          <h2 className="h6 fw-semibold mb-3">Record expense</h2>
          <form onSubmit={submitExpense}>
            <div className="row g-3">
              <div className="col-12 col-md-4">
                <label className="form-label">Category</label>
                <select
                  className="form-select"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  disabled={!expenseCategories.length}
                  required
                >
                  <option value="">Select category</option>
                  {expenseCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-6 col-md-2">
                <label className="form-label">Amount</label>
                <input
                  className="form-control"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>

              <div className="col-6 col-md-3">
                <label className="form-label">Date</label>
                <input
                  className="form-control"
                  type="date"
                  value={spentAt}
                  onChange={(e) => setSpentAt(e.target.value)}
                  required
                />
              </div>

              <div className="col-12 col-md-3">
                <label className="form-label">Description</label>
                <input
                  className="form-control"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional notes"
                />
              </div>
            </div>

            <button className="btn btn-primary mt-3" disabled={savingExpense || !expenseCategories.length}>
              {savingExpense ? "Saving…" : "Record expense"}
            </button>
          </form>
        </div>
      </section>

      <section className="card border-0 shadow-sm">
        <div className="card-body border-bottom p-3 p-md-4">
          <div className="row g-3 align-items-center">
            <div className="col">
              <h2 className="h6 fw-semibold mb-1">Expenses on selected day</h2>
              <p className="small text-body-secondary mb-0">
                Showing records for {formatDate(selectedDate)}.
              </p>
            </div>
            <div className="col-12 col-md-3">
              <label className="form-label">Date</label>
              <input
                className="form-control"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
              />
            </div>
            <div className="col-12 col-md-3">
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                <option value="all">All categories</option>
                {expenseCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12 col-md-3">
              <label className="form-label">Search</label>
              <input
                className="form-control"
                placeholder="Search description"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="px-3 px-md-4 py-3 border-bottom bg-body-tertiary">
          <div className="d-flex justify-content-between align-items-center gap-3">
            <span className="small text-body-secondary">Daily total</span>
            <span className="fw-semibold text-primary fs-5">{formatMoney(dailyTotal)}</span>
          </div>
        </div>

        {loadingExpenses ? (
          <div className="p-4 text-center text-body-secondary">Loading expenses...</div>
        ) : (
          <DataTable
            columns={columns}
            rows={filtered}
            emptyMessage="No expenses found for this date."
          />
        )}
      </section>
    </>
  );
}
