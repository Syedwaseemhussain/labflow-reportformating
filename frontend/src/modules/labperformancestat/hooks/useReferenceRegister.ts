// src/hooks/useReferenceRegister.ts
import { useState, useEffect } from 'react';
import { referenceRegisterApi, ReferenceRegisterItem, ReferenceRegisterResponse } from '@/services/referenceRegisterApi';

export const useReferenceRegister = (
    startDate: string,
    endDate: string,
    page: number = 1,
    pageSize: number = 20
) => {
    const [data, setData] = useState<ReferenceRegisterItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [pagination, setPagination] = useState({
        totalPages: 0,
        totalRecords: 0,
        currentPage: page,
        pageSize,
    });

    useEffect(() => {
        const fetchReferenceRegister = async () => {
            if (!startDate || !endDate) return;

            setLoading(true);
            setError(null);

            try {
                const response = await referenceRegisterApi.getReferenceRegister(
                    startDate,
                    endDate,
                    page,
                    pageSize
                );

                setData(response.data);
                setPagination({
                    totalPages: response.totalPages,
                    totalRecords: response.totalRecords,
                    currentPage: page,
                    pageSize,
                });
            } catch (err: any) {
                setError(err.response?.data?.message || 'Failed to fetch reference register');
            } finally {
                setLoading(false);
            }
        };

        fetchReferenceRegister();
    }, [startDate, endDate, page, pageSize]);

    const refetch = () => {
        setData([]);
        setError(null);
        // useEffect automatically refetch karega
    };

    return {
        data,
        loading,
        error,
        pagination,
        refetch,
    };
};