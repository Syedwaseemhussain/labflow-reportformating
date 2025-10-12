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
  // -----DateRangeFilterBar-------
  const [rangeOption, setRangeOption] = useState("today"); // default: Today
  const [startDate, setStartDate] = useState(""); // will be ISO string
  const [endDate, setEndDate] = useState("");
  const labTimezone = "Asia/Karachi"; // Or fetch from user/lab profile
  const navigate = useNavigate();





  const { formatDate } = useLabFormat();



  useEffect(() => {
    if (!startDate || !endDate) return;

    async function loadPatients() {
      setLoading(true);
      try {

        const apiFromDate = startDate ? dayjs(startDate).tz(labTimezone).startOf('day').utc().toISOString() : undefined;
        const apiToDate = endDate ? dayjs(endDate).tz(labTimezone).endOf('day').utc().toISOString() : undefined;
        //console.log('→ API dates:',startDate, endDate);

        const resp = await fetchPendingSamplePatientsPaginated({
          page,
          limit: pageSize,
          search: searchTerm,
          fromDate: apiFromDate,
          toDate: apiToDate,
        });
        //console.log("API Response", resp);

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
  //console.log("Fetching with params", { page, pageSize, searchTerm, startDate, endDate });



  const mappedPatients = useMemo(() => {
    // console.log("Raw patients data:", patients); // ✅ Pehle raw data dekhein
    const patientsMap = new Map();

    patients.forEach((group) => {
      // extract Mongo _id & display patientId
      const mongoId =
        group.patientMongoId ||            // fallback if _id is id
        ""; // fallback
      //console.log("MongoId", mongoId);

      const displayId =
        group.patientInfo?.patientId ||
        group.patientId ||
        group._id?.patientId ||
        "";

      const name =
        group.patientInfo?.name ||
        group.patientInfo?.fullName ||
        group.name ||
        group.fullName ||
        "";
      const referenceId = group.referenceId || "";

      if (!mongoId) return; // skip bad records
      const key = `${mongoId}_${referenceId || "noRef"}`;


      if (!patientsMap.has(key)) {
        patientsMap.set(key, {
          _id: mongoId,
          id: key,                        // for React key
          patientId: displayId,                // ODC-PAT-xxxx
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
        tubeType: group.displayTubeType || group._id?.tubeType || group.tubeType || "Unlabeled Tube",
        collectionDate: group._id?.collectionDate || group.collectionDate || "",
        tests: group.orders || [],
        sampleNumber: group.sampleNumber || "",
        referenceId: referenceId,
      });
    });
    //console.log("ReferenceId available:", referenceId);

    return Array.from(patientsMap.values());
  }, [patients]);


  //console.log("Patient", patients);
  //console.log("fromDate", fromDate, "toDate", toDate);



  const handleCollectSample = (patient: any, order: any) => {
    setSelectedPatient({ ...patient, singleOrder: order });
    setActionType("collect");
    setShowForm(true);
  };

  const handleCollectAllSamples = async (group: any, patient: any) => {

    // All test ids for this tube group
    const testIds = group.tests.map((t: any) => t.testId);

    // Fetch inventory items required for these tests (from backend)
    const labId = patient.labId || user?.labId;
    const inventoryItems = await fetchSampleInventoryForTests({ labId, testIds });
    //console.log("Inventory Items", inventoryItems);
    //console.log("Groups",group.tests) ;

    setSelectedPatient({
      ...patient,
      _id: patient._id,
      patientId: patient.patientId,
      multipleOrders: group.tests.map((t: any) => ({
        id: t.id,
        testId: t.test || t.testId,
        //patientTestId: t._id || t.id, 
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
    // console.log("selectedPatient", selectedPatient);
    return (
      <SampleCollectionForm
        patient={{
          _id: selectedPatient._id,
          patientId: selectedPatient.patientId,
          name: selectedPatient.name,
          //dateOfBirth: selectedPatient.dateOfBirth,
          gender: selectedPatient.gender,
          //contact: selectedPatient.contact,
          testOrdered: selectedPatient.tests?.[0]?.testName || "N/A",
          orderDate: selectedPatient.tests?.[0]?.orderDate,
          sampleStatus: selectedPatient.tests?.[0]?.sampleStatus,
          patientId: selectedPatient.patientId,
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col-reverse md:flex-row md:items-center md:justify-between gap-4 mb-8">
        {/* Metrics Cards */}
        <div className="flex gap-4 flex-1">
          <Card className="min-w-[160px] max-w-[220px] w-full sm:w-[200px] border-blue-100 bg-blue-50 shadow-xs hover:shadow-md transition">
            <CardContent className="flex flex-col py-4 px-6 items-start">
              <span className="text-xs text-blue-700 mb-1">Total Patients</span>
              <span className="text-3xl font-extrabold text-blue-900">{totalPatients}</span>
            </CardContent>
          </Card>
          <Card className="min-w-[160px] max-w-[220px] w-full sm:w-[200px] border-blue-100 bg-blue-50 shadow-xs hover:shadow-md transition">
            <CardContent className="flex flex-col py-4 px-6 items-start">
              <span className="text-xs text-blue-700 mb-1">Total Samples</span>
              <span className="text-3xl font-extrabold text-blue-900">{totalSamples}</span>
            </CardContent>
          </Card>
          <Card className="min-w-[160px] max-w-[220px] w-full sm:w-[200px] border-blue-100 bg-blue-50 shadow-xs hover:shadow-md transition">
            <CardContent className="flex flex-col py-4 px-6 items-start">
              <span className="text-xs text-green-600 mb-1 font-medium">Samples Collected</span>
              <span className="text-3xl font-extrabold text-green-600">{totalCollected}</span>
              <span className="text-xs text-muted-foreground mt-1">in selected date range</span>
            </CardContent>
          </Card>
        </div>

        {/* Filter Date Range  */}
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
        <Card className="shadow-xs">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Search className="h-5 w-5" />
              Search Patients
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by patient name, ID, or test..."
                value={searchTerm}
                onChange={(e) => {
                  setPage(1);
                  setSearchTerm(e.target.value);
                }}
                className="pl-10 rounded-full border-blue-100 shadow-md"
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Patients List */}
      <div className="grid gap-4">
        {mappedPatients.length === 0 && !loading && (
          <Card>
            <CardContent className="py-12 text-center">
              <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="font-semibold text-lg mb-2">No patients found</h3>
              <p className="text-muted-foreground">
                Try adjusting your search terms or check if there are any pending samples.
              </p>
            </CardContent>
          </Card>
        )}

        {mappedPatients.map((patient) => (
          <Card
            key={patient.id}
            className="transition mb-4 border-blue-100 shadow-sm hover:shadow-lg cursor-pointer"
          >
            <CardHeader
              className="select-none"
              onClick={() => handleExpandPatient(patient.id)}
            >
              <div className="flex items-center gap-4">
                <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-2xl font-bold text-blue-600 shadow">
                  {patient.name?.[0] || "?"}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-lg">{patient.name}</div>
                  <div className="text-xs text-gray-500 mt-1">
                    {patient.gender} | {calculateAge(patient.dateOfBirth)} | {patient.contact}
                  </div>
                  <div className="text-xs text-gray-400">
                    Patient ID: {patient.patientId}
                  </div>
                  <div className="text-xs text-gray-400">
                    
                    {patient.referenceId ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        // TestsDisplay.tsx mein ReferenceId click handler update karein
                        onClick={() => {
                          // ✅ ALL TIME DATE RANGE SET KAREIN
                          const params = new URLSearchParams({
                            referenceId: patient.referenceId,
                            patientId: patient.patientId,
                            patientName: patient.patientName,
                            rangeOption: "all", // ✅ ALL TIME
                            startDate: dayjs().subtract(1, 'year').format("YYYY-MM-DD"), // ✅ 1 YEAR BACK
                            endDate: dayjs().add(1, 'day').format("YYYY-MM-DD") // ✅ TOMORROW
                          });

                          navigate(`/tests?${params.toString()}`);
                          
                          
                        }}
                        className="inline-flex items-center px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-50 to-indigo-50 text-purple-500 text-xs font-semibold border border-purple-200/60 hover:from-purple-100 hover:to-indigo-100 hover:border-purple-300 hover:shadow-sm transition-all duration-200 shadow-xs"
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
              <CardContent>
                {patient.tubeGroups?.length > 0 && patient.tubeGroups.map((group: any, idx: number) => {
                  const sortedTests = [...group.tests].sort((a, b) => a.testName.localeCompare(b.testName));
                  return (
                    <div
                      key={`${group.tubeType}-${idx}`}
                      className="rounded-xl bg-gradient-to-br from-blue-50 to-blue-100 p-5 mb-5 border border-blue-200 flex flex-col sm:flex-row items-start sm:items-center gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-200 flex items-center justify-center text-blue-700 text-xl">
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
                          <div className="font-bold text-md text-blue-900">
                            {group.tubeType || "Unlabeled Tube"}
                          </div>
                          <div className="flex gap-2 mt-1">
                            <span className="inline-block px-2 py-0.5 rounded bg-blue-100 text-xs text-blue-700 border border-blue-300">
                              Collection: {group.collectionDate}
                            </span>

                            <span className="inline-block px-2 py-0.5 rounded bg-blue-200 text-xs text-blue-800 border border-blue-400 font-semibold">
                              {sortedTests.length} Test{sortedTests.length > 1 ? "s" : ""}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex-1">
                        <ul className="ml-2 mt-2 space-y-1">
                          {sortedTests.map((test) => (
                            <li key={test.testId} className="flex items-center gap-2 text-sm text-gray-700">
                              <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                              <span>{test.testName}</span>
                              {test.sampleNumber && (
                                <span className="ml-2 px-2 py-0.5 rounded bg-green-100 text-green-800 text-xs font-semibold border border-green-300">
                                  Sample: {test.sampleNumber}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                      {group.tests.every(test => test.sampleStatus === "collected") ? (
                        <div className="flex items-center gap-4">
                          <Button variant="secondary" disabled className="flex items-center gap-2 mt-3 sm:mt-0 shadow">
                            ✅ Collected
                          </Button>
                          {group.sampleNumber && (
                            <span className="ml-2 px-3 py-1 rounded bg-green-50 text-green-700 text-sm font-semibold border border-green-200">
                              Sample ID: {group.sampleNumber}
                            </span>
                          )}
                        </div>
                      ) : (
                        <IfHasPermission permission="process_test">
                          <Button
                            variant="primary"
                            className="flex items-center gap-2 mt-3 sm:mt-0 shadow"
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
    </div >
  );

}
