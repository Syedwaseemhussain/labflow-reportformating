import React, { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { FileText, Search } from "lucide-react";
import { SampleCollectionForm } from "./SampleCollectionForm";
import { createSampleCollection, fetchPendingSamplePatientsPaginated, fetchSampleInventoryForTests } from '@sample-collection/api/sampleCollectionApi';
import { calculateAge } from "@/lib/utils";
import { useLabFormat } from "@/hooks/useLabFormat";
import Pagination from "@/components/Pagination";
import { useAuth } from "@/contexts/AuthContext";
import { DateRangeFilterBar } from "@/components/shared/DateRangeFilterBar";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { IfHasPermission } from "@/components/secure/IfHasPermission";
import { useNavigate } from "react-router-dom";
dayjs.extend(utc);
dayjs.extend(timezone);

export function PatientSampleList() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [reload, setReload] = useState(0);
  const [actionType, setActionType] = useState<"collect" | "collected">("collect");
  const [openPatientId, setOpenPatientId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPatients, setTotalPatients] = useState(0);
  const [totalSamples, setTotalSamples] = useState(0);
  const [totalCollected, setTotalCollected] = useState(0);
  const [referenceId, setReferenceId] = useState(0);
  const [visibleTests, setVisibleTests] = useState<Record<string, number>>({});
  const [inventoryLoading, setInventoryLoading] = useState(false);

  // Date Range State
  const [rangeOption, setRangeOption] = useState("today");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const labTimezone = "Asia/Karachi";
  const navigate = useNavigate();

  const { formatDate } = useLabFormat();

  useEffect(() => {
    if (!startDate || !endDate) return;

    async function loadPatients() {
      setLoading(true);
      try {
        const apiFromDate = startDate ? dayjs(startDate).tz(labTimezone).startOf('day').utc().toISOString() : undefined;
        const apiToDate = endDate ? dayjs(endDate).tz(labTimezone).endOf('day').utc().toISOString() : undefined;

        const resp = await fetchPendingSamplePatientsPaginated({
          page,
          limit: pageSize,
          search: searchTerm,
          fromDate: apiFromDate,
          toDate: apiToDate,
        });

        setPatients(resp.data || []);
        setTotalSamples(resp.totalSamples || 0);
        setTotalPatients(resp.totalPatients || 0);
        setTotalCollected(resp.totalCollected || 0);
        setReferenceId(resp.referenceId || 0);
      } catch (error) {
        console.error('Failed to load patients:', error);
      } finally {
        setLoading(false);
      }
    }

    loadPatients();
  }, [page, pageSize, searchTerm, startDate, endDate, reload]);

  const mappedPatients = useMemo(() => {
    const patientsMap = new Map();

    patients.forEach((group) => {
      const mongoId = group.patientMongoId || "";
      const displayId = group.patientInfo?.patientId || group.patientId || group._id?.patientId || "";
      const name = group.patientInfo?.name || group.patientInfo?.fullName || group.name || group.fullName || "";
      const referenceId = group.referenceId || "";

      if (!mongoId) return;
      const key = `${mongoId}_${referenceId || "noRef"}`;

      if (!patientsMap.has(key)) {
        patientsMap.set(key, {
          _id: mongoId,
          id: key,
          patientId: displayId,
          name: name,
          dateOfBirth: group.patientInfo?.dateOfBirth || group.dateOfBirth || null,
          gender: group.patientInfo?.gender || group.gender || "",
          contact: group.patientInfo?.contactNumber || group.contact || "",
          referenceId: referenceId,
          tubeGroups: [],
          orders: [],
        });
      }

      patientsMap.get(key).tubeGroups.push({
        tubeType: group.displayTubeType || group._id?.tubeType || group.tubeType || "Standard Collection",
        collectionDate: group._id?.collectionDate || group.collectionDate || "",
        tests: group.orders || [],
        sampleNumber: group.sampleNumber || "",
        referenceId: referenceId,
        status: group.orders?.[0]?.status || "pending", // ✅ Capture status
      });
    });

    return Array.from(patientsMap.values());
  }, [patients]);

  const handleCollectSample = (patient: any, order: any) => {
    setSelectedPatient({ ...patient, singleOrder: order });
    setActionType("collect");
    setShowForm(true);
  };

  const handleCollectAllSamples = async (group: any, patient: any) => {
    const testIds = group.tests.map((t: any) => t.testId);
    const labId = patient.labId || user?.labId;
    const inventoryItems = await fetchSampleInventoryForTests({ labId, testIds });

    setSelectedPatient({
      ...patient,
      _id: patient._id,
      patientId: patient.patientId,
      multipleOrders: group.tests.map((t: any) => ({
        id: t.id,
        testId: t.test || t.testId,
        testName: t.testName,
        orderDate: t.orderDate,
        sampleStatus: t.sampleStatus,
      })),
      tubeType: group.tubeType,
      collectionDate: group.collectionDate,
      tests: group.tests,
      inventoryItems,
    });
    setActionType("collect");
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedPatient(null);
    setReload(r => r + 1);
  };

  const handleExpandPatient = (patientId: string) => {
    if (openPatientId === patientId) {
      setOpenPatientId(null);
    } else {
      setOpenPatientId(patientId);
      setVisibleTests(prev => ({ ...prev, [patientId]: 5 }));
    }
  };

  const loadMoreTests = (patientId: string) => {
    setVisibleTests(prev => ({ ...prev, [patientId]: (prev[patientId] || 5) + 5 }));
  };

  if (showForm && selectedPatient) {
    return (
      <SampleCollectionForm
        patient={{
          _id: selectedPatient._id,
          patientId: selectedPatient.patientId,
          name: selectedPatient.name,
          gender: selectedPatient.gender,
          testOrdered: selectedPatient.tests?.[0]?.testName || "N/A",
          orderDate: selectedPatient.tests?.[0]?.orderDate,
          sampleStatus: selectedPatient.tests?.[0]?.sampleStatus,
        }}
        order={selectedPatient.singleOrder}
        multipleOrders={selectedPatient.multipleOrders}
        inventoryItems={selectedPatient.inventoryItems || []}
        actionType={actionType}
        onClose={handleCloseForm}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 dark:bg-gray-900 dark:text-white">
      <div className="flex flex-col-reverse md:flex-row md:items-center md:justify-between gap-4 mb-8">
        {/* Metrics Cards */}
        <div className="flex gap-4 flex-1">
          <Card className="min-w-[160px] max-w-[220px] w-full sm:w-[200px] border-blue-100 bg-blue-50 shadow-xs hover:shadow-md transition dark:bg-blue-900/20 dark:border-blue-800">
            <CardContent className="flex flex-col py-4 px-6 items-start">
              <span className="text-xs text-blue-700 mb-1 dark:text-blue-300">Total Patients</span>
              <span className="text-3xl font-extrabold text-blue-900 dark:text-blue-100">{totalPatients}</span>
            </CardContent>
          </Card>
          <Card className="min-w-[160px] max-w-[220px] w-full sm:w-[200px] border-blue-100 bg-blue-50 shadow-xs hover:shadow-md transition dark:bg-blue-900/20 dark:border-blue-800">
            <CardContent className="flex flex-col py-4 px-6 items-start">
              <span className="text-xs text-blue-700 mb-1 dark:text-blue-300">Total Samples</span>
              <span className="text-3xl font-extrabold text-blue-900 dark:text-blue-100">{totalSamples}</span>
            </CardContent>
          </Card>
          <Card className="min-w-[160px] max-w-[220px] w-full sm:w-[200px] border-blue-100 bg-blue-50 shadow-xs hover:shadow-md transition dark:bg-green-900/20 dark:border-green-800">
            <CardContent className="flex flex-col py-4 px-6 items-start">
              <span className="text-xs text-green-600 mb-1 font-medium dark:text-green-400">Samples Collected</span>
              <span className="text-3xl font-extrabold text-green-600 dark:text-green-400">{totalCollected}</span>
              <span className="text-xs text-muted-foreground mt-1 dark:text-gray-400">in selected date range</span>
            </CardContent>
          </Card>
        </div>

        {/* Filter Date Range */}
        <div className="md:ml-6 flex-shrink-0">
          <DateRangeFilterBar
            rangeOption={rangeOption}
            setRangeOption={setRangeOption}
            startDate={startDate}
            setStartDate={setStartDate}
            endDate={endDate}
            setEndDate={setEndDate}
            labTimezone={labTimezone}
          />
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-2">
        <Card className="shadow-xs dark:bg-gray-800 dark:border-gray-700">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg dark:text-white">
              <Search className="h-5 w-5" />
              Search Patients
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground dark:text-gray-400" />
              <Input
                placeholder="Search by patient name, ID, or test..."
                value={searchTerm}
                onChange={(e) => {
                  setPage(1);
                  setSearchTerm(e.target.value);
                }}
                className="pl-10 rounded-full border-blue-100 shadow-md dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Patients List */}
      <div className="grid gap-4">
        {mappedPatients.length === 0 && !loading && (
          <Card className="dark:bg-gray-800 dark:border-gray-700">
            <CardContent className="py-12 text-center">
              <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4 dark:text-gray-400" />
              <h3 className="font-semibold text-lg mb-2 dark:text-white">No patients found</h3>
              <p className="text-muted-foreground dark:text-gray-400">
                Try adjusting your search terms or check if there are any pending samples.
              </p>
            </CardContent>
          </Card>
        )}

        {mappedPatients.map((patient) => (
          <Card
            key={patient.id}
            className="transition mb-4 border-blue-100 shadow-sm hover:shadow-lg cursor-pointer dark:bg-gray-800 dark:border-gray-700 dark:hover:shadow-gray-700"
          >
            <CardHeader
              className="select-none dark:bg-gray-800"
              onClick={() => handleExpandPatient(patient.id)}
            >
              <div className="flex items-center gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-2xl font-bold text-blue-600 shadow dark:bg-blue-900 dark:text-blue-300">
                  {patient.name?.[0] || "?"}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-lg dark:text-white">{patient.name}</div>
                  <div className="text-xs text-gray-500 mt-1 dark:text-gray-400">
                    {patient.gender} | {calculateAge(patient.dateOfBirth)} | {patient.contact}
                  </div>
                  <div className="text-xs text-gray-400 dark:text-gray-500">
                    Patient ID: {patient.patientId}
                  </div>
                  <div className="text-xs text-gray-400 dark:text-gray-500">
                    {patient.referenceId ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          const params = new URLSearchParams({
                            referenceId: patient.referenceId,
                            patientId: patient.patientId,
                            patientName: patient.name,
                            rangeOption: "all",
                            startDate: dayjs().subtract(1, 'year').format("YYYY-MM-DD"),
                            endDate: dayjs().add(1, 'day').format("YYYY-MM-DD")
                          });
                          navigate(`/lab/tests?${params.toString()}`);
                        }}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-50 to-indigo-50 text-purple-500 text-xs font-semibold border border-purple-200/60 hover:from-purple-100 hover:to-indigo-100 hover:border-purple-300 hover:shadow-sm transition-all duration-200 shadow-xs dark:from-purple-900/20 dark:to-indigo-900/20 dark:text-purple-300 dark:border-purple-700/30 dark:hover:from-purple-800/30 dark:hover:to-indigo-800/30"
                      >
                        <FileText className="h-3 w-3 mr-1" />
                        Ref: {patient.referenceId}
                      </Button>
                    ) : (
                      "N/A"
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>

            {openPatientId === patient.id && (
              <CardContent className="dark:bg-gray-800">
                {patient.tubeGroups?.length > 0 && patient.tubeGroups.map((group: any, idx: number) => {
                  const sortedTests = [...group.tests].sort((a, b) => a.testName.localeCompare(b.testName));
                  return (
                    <div
                      key={`${group.tubeType}-${idx}`}
                      className="rounded-xl bg-gradient-to-br from-blue-50 to-blue-100 p-5 mb-5 border border-blue-200 flex flex-col sm:flex-row items-start sm:items-center gap-4 dark:from-blue-900/20 dark:to-blue-800/20 dark:border-blue-700"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-200 flex items-center justify-center text-blue-700 text-xl dark:bg-blue-800 dark:text-blue-300">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeWidth={2}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M7 4v16M17 4v16M5 8h14"
                            />
                          </svg>
                        </div>
                        <div>
                          <div className="font-bold text-md text-blue-900 dark:text-blue-100">
                            {group.tubeType === "Unlabeled Tube" ? "Standard Collection" : (group.tubeType || "Standard Collection")}
                          </div>
                          <div className="flex gap-2 mt-1">
                            <span className="inline-block px-2 py-0.5 rounded bg-blue-100 text-xs text-blue-700 border border-blue-300 dark:bg-blue-800 dark:text-blue-300 dark:border-blue-600">
                              Collection: {group.collectionDate}
                            </span>
                            <span className="inline-block px-2 py-0.5 rounded bg-blue-200 text-xs text-blue-800 border border-blue-400 font-semibold dark:bg-blue-700 dark:text-blue-200 dark:border-blue-500">
                              {sortedTests.length} Test{sortedTests.length > 1 ? "s" : ""}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex-1">
                        <ul className="ml-2 mt-2 space-y-1">
                          {sortedTests.map((test) => (
                            <li key={test.testId} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
                              <span className="w-2 h-2 rounded-full bg-blue-400 dark:bg-blue-500"></span>
                              <span>{test.testName}</span>
                              {test.sampleNumber && (
                                <span className="ml-2 px-2 py-0.5 rounded bg-green-100 text-green-800 text-xs font-semibold border border-green-300 dark:bg-green-800 dark:text-green-300 dark:border-green-600">
                                  Sample: {test.sampleNumber}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                      {group.tests.every(test => test.sampleStatus === "collected") ? (
                        <div className="flex items-center gap-4">
                          <Button variant="secondary" disabled className="flex items-center gap-2 mt-3 sm:mt-0 shadow bg-green-100 text-green-700 dark:bg-green-800 dark:text-green-300">
                            ✅ Collected
                          </Button>
                          {group.sampleNumber && (
                            <span className="ml-2 px-3 py-1 rounded bg-green-50 text-green-700 text-sm font-semibold border border-green-200 dark:bg-green-800 dark:text-green-300 dark:border-green-600">
                              Sample ID: {group.sampleNumber}
                            </span>
                          )}
                        </div>
                      ) : group.tests.every((t: any) => ["completed", "approved"].includes(t.status)) ? (
                        <div className="flex items-center gap-4 mt-3 sm:mt-0">
                          <span className="px-3 py-1.5 rounded-lg bg-gray-100 text-gray-600 border border-gray-200 text-sm font-medium flex items-center gap-2 dark:bg-gray-700 dark:text-gray-300 dark:border-gray-600 mr-2">
                            ℹ️ Test Completed (Skipped)
                          </span>
                        </div>
                      ) : (
                        <IfHasPermission permission="collect_samples">
                          <Button
                            variant="default"
                            className="flex items-center gap-2 mt-3 sm:mt-0 shadow bg-accent hover:bg-accent/90 text-accent-foreground"
                            onClick={() => handleCollectAllSamples(group, patient)}
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2h6v2M12 3v12" />
                            </svg>
                            Collect Samples
                          </Button>
                        </IfHasPermission>
                      )}

                    </div>
                  );
                })}
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {/* Pagination */}
      <Pagination
        page={page}
        pageSize={pageSize}
        total={totalPatients}
        onPageChange={(newPage) => {
          setPage(newPage);
          window.scrollTo(0, 0);
        }}
        onPageSizeChange={setPageSize}
        pageSizeOptions={[10, 25, 50, 100]}
        isLoading={loading}
      />
    </div>
  );
}