import { useState, useEffect } from "react";

export function usePaginatedData(fetcher, initialParams = {}) {
  const [page, setPage] = useState(initialParams.page || 1);
  const [pageSize, setPageSize] = useState(initialParams.pageSize || 25);
  const [filters, setFilters] = useState(initialParams.filters || {});
  const [data, setData] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // main loader
  useEffect(() => {
    setLoading(true);
    fetcher(page, pageSize, filters)
      .then(res => {
        setData(res.items ?? res.data ?? []);
        setTotal(res.total ?? res.pagination?.total ?? 0);
        setError(null);
      })
      .catch(setError)
      .finally(() => setLoading(false));
  }, [page, pageSize, filters]);

  // manual reload for same page/filters (force reload)
  const reload = () => {
    setLoading(true);
    fetcher(page, pageSize, filters)
      .then(res => {
        setData(res.items ?? res.data ?? []);
        setTotal(res.total ?? res.pagination?.total ?? 0);
        setError(null);
      })
      .catch(setError)
      .finally(() => setLoading(false));
  };

  return {
    page, setPage,
    pageSize, setPageSize,
    total,
    data,
    loading,
    error,
    filters, setFilters,
    reset: () => { setPage(1); setFilters({}); },
    reload, // <--- fix
  };
}
