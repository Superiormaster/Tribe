'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '@/utils/api';
import {
Users,
Star,
RefreshCw,
CheckCircle2,
XCircle,
Clock,
ChevronLeft,
ChevronRight,
ExternalLink,
Award,
Filter,
UserCheck,
X,
} from 'lucide-react';

type ApplicationStatus =
| 'pending'
| 'approved'
| 'rejected'
| 'withdrawn';

type CreatorCategory =
| 'lifestyle'
| 'fashion'
| 'beauty'
| 'comedy'
| 'entertainment'
| 'football'
| 'sports'
| 'gaming'
| 'music'
| 'education'
| 'technology'
| 'influencer'
| 'other';

type FoundingCreatorApplication = {
id: number;
username: string;
creator_category: CreatorCategory;
social_media_handle: string;
audience_size: number;
introduction: string;
status: ApplicationStatus;
review_note: string;
reviewed_at: string | null;
created_at: string;
};

type FoundingCreator = {
id: number;
username: string;
full_name: string;
avatar: string | null;
creator_number: string;
status: 'active' | 'inactive' | 'suspended';
approved_at: string;
};

type PaginatedResponse<T> = {
count: number;
next: string | null;
previous: string | null;
results: T[];
};

type StatusFilter =
| 'all'
| ApplicationStatus;

const APPLICATIONS_URL = 'api/founding-creators/applications/';
const CREATORS_URL = 'api/founding-creators/creators/';

const PAGE_SIZE = 10;

const categoryLabels: Record<CreatorCategory, string> = {
lifestyle: 'Lifestyle',
fashion: 'Fashion',
beauty: 'Beauty',
comedy: 'Comedy',
entertainment: 'Entertainment',
football: 'Football',
sports: 'Sports',
gaming: 'Gaming',
music: 'Music',
education: 'Education',
technology: 'Technology',
influencer: 'Influencer',
other: 'Other',
};

function formatDate(date: string | null) {
if (!date) return 'N/A';

return new Date(date).toLocaleDateString(undefined, {
day: 'numeric',
month: 'short',
year: 'numeric',
});
}

function getStatusStyle(status: string) {
switch (status) {
case 'active':
case 'approved':
return 'bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-300';

case 'pending':
  return 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300';

case 'rejected':
case 'suspended':
  return 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300';

default:
  return 'bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-gray-400';

}
}

function getErrorMessage(error: unknown, fallback: string) {
if (error instanceof Error && error.message) {
return error.message;
}

return fallback;
}

export default function AdminFoundingCreatorsPage() {
const [applications, setApplications] = useState<
FoundingCreatorApplication[]

>([]);

const [creators, setCreators] = useState<FoundingCreator[]>([]);
const [creatorsPage, setCreatorsPage] = useState(1);
const [creatorsCount, setCreatorsCount] = useState(0);

const [creatorsNext, setCreatorsNext] = useState<string | null>(null);
const [creatorsPrevious, setCreatorsPrevious] = useState<string | null>(null);
const [creatorsPaginated, setCreatorsPaginated] = useState(false);

const [loading, setLoading] = useState(true);
const [refreshing, setRefreshing] = useState(false);

const [error, setError] = useState('');
const [success, setSuccess] = useState('');

const [filter, setFilter] = useState<StatusFilter>('all');

const [currentPage, setCurrentPage] = useState(1);
const [totalCount, setTotalCount] = useState(0);

const [serverNext, setServerNext] = useState<string | null>(null);
const [serverPrevious, setServerPrevious] = useState<string | null>(null);
const [serverPaginated, setServerPaginated] = useState(false);

const [processingId, setProcessingId] = useState<number | null>(null);

const [selectedApplication, setSelectedApplication] =
useState<FoundingCreatorApplication | null>(null);

const [rejectingApplication, setRejectingApplication] =
useState<FoundingCreatorApplication | null>(null);

const [rejectionReason, setRejectionReason] = useState('');

const [showCreators, setShowCreators] = useState(false);

// --------------------------------------------------
// FETCH APPLICATIONS
// --------------------------------------------------

const fetchApplications = useCallback(async () => {
const query = new URLSearchParams();

query.set('page', String(currentPage));
query.set('page_size', String(PAGE_SIZE));

if (filter !== 'all') {
  query.set('status', filter);
}

const data = await apiRequest(
  `${APPLICATIONS_URL}?${query.toString()}`
);

const isPaginated =
  !Array.isArray(data) &&
  Array.isArray(data?.results);

if (isPaginated) {
  const response = data as PaginatedResponse<FoundingCreatorApplication>;

  setApplications(response.results);
  setTotalCount(response.count);
  setServerNext(response.next);
  setServerPrevious(response.previous);
  setServerPaginated(true);

} else {
  const list = Array.isArray(data) ? data : [];

  const filtered = filter === 'all'
    ? list
    : list.filter(
        (application: FoundingCreatorApplication) =>
          application.status === filter
      );

  setTotalCount(filtered.length);

  const start = (currentPage - 1) * PAGE_SIZE;

  setApplications(
    filtered.slice(start, start + PAGE_SIZE)
  );

  setServerNext(null);
  setServerPrevious(null);
  setServerPaginated(false);
}

}, [currentPage, filter]);

// --------------------------------------------------
// FETCH ACTIVE CREATORS
// --------------------------------------------------

const fetchCreators = useCallback(async () => {
  const query = new URLSearchParams();

  query.set('page', String(creatorsPage));
  query.set('page_size', String(PAGE_SIZE));

  const data = await apiRequest(
    `${CREATORS_URL}?${query.toString()}`
  );

  const isPaginated =
    !Array.isArray(data) &&
    Array.isArray(data?.results);

  if (isPaginated) {
    const response = data as PaginatedResponse<FoundingCreator>;

    setCreators(response.results);
    setCreatorsCount(response.count);
    setCreatorsNext(response.next);
    setCreatorsPrevious(response.previous);
    setCreatorsPaginated(true);

  } else {
    const list = Array.isArray(data) ? data : [];

    setCreators(list);
    setCreatorsCount(list.length);
    setCreatorsNext(null);
    setCreatorsPrevious(null);
    setCreatorsPaginated(false);
  }

}, [creatorsPage]);

// --------------------------------------------------
// INITIAL DATA
// --------------------------------------------------

const fetchData = useCallback(async (isRefresh = false) => {
if (isRefresh) {
setRefreshing(true);
} else {
setLoading(true);
}

setError('');

try {
  await Promise.all([
    fetchApplications(),
    fetchCreators(),
  ]);

} catch (err) {
  console.error(
    'Failed to load founding creator data:',
    err
  );

  setError(
    getErrorMessage(
      err,
      'Unable to load founding creator data.'
    )
  );

} finally {
  setLoading(false);
  setRefreshing(false);
}

}, [fetchApplications, fetchCreators]);

useEffect(() => {
fetchData();
}, [fetchData]);

// --------------------------------------------------
// FILTER
// --------------------------------------------------

const handleFilterChange = (value: StatusFilter) => {
setFilter(value);
setCurrentPage(1);
setSelectedApplication(null);
setError('');
setSuccess('');
};

// --------------------------------------------------
// APPROVE APPLICATION
// --------------------------------------------------

const handleApprove = async (
application: FoundingCreatorApplication
) => {
const confirmed = window.confirm(
`Approve @${application.username} as a Tribe Founding Creator?`
);

if (!confirmed) return;

setProcessingId(application.id);
setError('');
setSuccess('');

try {
  await apiRequest(
    `${APPLICATIONS_URL}${application.id}/approve/`,
    {
      method: 'POST',
    }
  );

  setSuccess(
    `@${application.username} has been approved as a Founding Creator.`
  );

  setSelectedApplication(null);

  await fetchData(true);

} catch (err) {
  console.error('Approval failed:', err);

  setError(
    getErrorMessage(
      err,
      'Unable to approve this application.'
    )
  );

} finally {
  setProcessingId(null);
}

};

// --------------------------------------------------
// REJECT APPLICATION
// --------------------------------------------------

const handleReject = async () => {
if (!rejectingApplication) return;

const application = rejectingApplication;

setProcessingId(application.id);
setError('');
setSuccess('');

try {
  await apiRequest(
    `${APPLICATIONS_URL}${application.id}/reject/`,
    {
      method: 'POST',
      data: {
        reason: rejectionReason.trim(),
      },
    }
  );

  setSuccess(
    `Application from @${application.username} was rejected.`
  );

  setRejectingApplication(null);
  setSelectedApplication(null);
  setRejectionReason('');

  await fetchData(true);

} catch (err) {
  console.error('Rejection failed:', err);

  setError(
    getErrorMessage(
      err,
      'Unable to reject this application.'
    )
  );

} finally {
  setProcessingId(null);
}

};

// --------------------------------------------------
// PAGINATION
// --------------------------------------------------

const totalPages = Math.max(
1,
Math.ceil(totalCount / PAGE_SIZE)
);

const canGoPrevious = serverPaginated
? Boolean(serverPrevious)
: currentPage > 1;

const canGoNext = serverPaginated
? Boolean(serverNext)
: currentPage < totalPages;

const changePage = (page: number) => {
if (page < 1) return;

setCurrentPage(page);

window.scrollTo({
  top: 0,
  behavior: 'smooth',
});

};

// --------------------------------------------------
// COUNTS
// --------------------------------------------------

const activeCreators = creatorsCount;

const pendingOnPage = applications.filter(
(application) => application.status === 'pending'
).length;

// --------------------------------------------------
// RENDER
// --------------------------------------------------

return (
<main className="min-h-screen bg-gray-50 p-4 text-gray-900 dark:bg-zinc-950 dark:text-white sm:p-6">

  <div className="mx-auto max-w-7xl">

    {/* HEADER */}

    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

      <div>
        <div className="flex items-center gap-2">
          <Star className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />

          <h1 className="text-2xl font-bold sm:text-3xl">
            Founding Creators
          </h1>
        </div>

        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
          Review applications, approve creators and manage
          Tribe's Founding Creator programme.
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          setCreatorsPage(1);
          setCurrentPage(1);
          fetchData(true);
        }}
        disabled={refreshing || loading}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold transition hover:bg-gray-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:bg-zinc-800"
      >
        <RefreshCw
          className={`h-4 w-4 ${
            refreshing ? 'animate-spin' : ''
          }`}
        />

        {refreshing ? 'Refreshing...' : 'Refresh'}
      </button>

    </header>

    {/* NOTIFICATIONS */}

    {error && (
      <div
        role="alert"
        className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
      >
        <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
        {error}
      </div>
    )}

    {success && (
      <div
        role="status"
        className="mb-5 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300"
      >
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
        {success}
      </div>
    )}

    {/* STATISTICS */}

    <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">

      <StatCard
        icon={Users}
        label="Applications on this page"
        value={applications.length}
        description="Currently displayed"
      />

      <StatCard
        icon={Clock}
        label="Pending on this page"
        value={pendingOnPage}
        description="Awaiting review"
      />

      <StatCard
        icon={Award}
        label="Active Founding Creators"
        value={activeCreators}
        description="Approved memberships"
      />

    </section>

    {/* ACTIVE CREATORS TOGGLE */}

    <section className="mb-8">

      <button
        type="button"
        onClick={() => setShowCreators(!showCreators)}
        className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white p-4 text-left transition hover:bg-gray-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800"
      >

        <div className="flex items-center gap-3">

          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-500/10 text-green-600 dark:text-green-400">
            <UserCheck className="h-5 w-5" />
          </div>

          <div>
            <h2 className="font-semibold">
              Active Founding Creators
            </h2>

            <p className="text-xs text-gray-500 dark:text-gray-400">
              {activeCreators} active memberships
            </p>
          </div>

        </div>

        <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
          {showCreators ? 'Hide' : 'View'}
        </span>

      </button>

      {showCreators && (
        <div className="mt-3 space-y-3">

          {creators.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-300 p-8 text-center dark:border-zinc-700">
              No founding creators found.
            </div>
          ) : (
            creators.map((creator) => (
              <article
                key={creator.id}
                className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:flex-row sm:items-center sm:justify-between"
              >

                <div className="flex items-center gap-3">

                  {creator.avatar ? (
                    <img
                      src={creator.avatar}
                      alt={creator.username}
                      className="h-11 w-11 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-100 font-bold text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                      {creator.username?.charAt(0).toUpperCase()}
                    </div>
                  )}

                  <div>
                    <h3 className="font-semibold">
                      {creator.full_name || creator.username}
                    </h3>

                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      @{creator.username}
                    </p>
                  </div>

                </div>

                <div className="flex flex-wrap items-center gap-3">

                  <span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                    {creator.creator_number}
                  </span>

                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(creator.status)}`}>
                    {creator.status}
                  </span>

                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    Approved {formatDate(creator.approved_at)}
                  </span>

                </div>

              </article>
            ))
          )}

        </div>
      )}

      {creatorsPaginated && creatorsCount > PAGE_SIZE && (
        <div className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:flex-row sm:items-center sm:justify-between">
      
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Showing{' '}
            {(creatorsPage - 1) * PAGE_SIZE + 1}
            {' '}to{' '}
            {Math.min(
              creatorsPage * PAGE_SIZE,
              creatorsCount
            )}
            {' '}of {creatorsCount} active creators
          </p>
      
          <div className="flex items-center gap-2">
      
            <button
              type="button"
              disabled={!creatorsPrevious}
              onClick={() => {
                setCreatorsPage((page) => Math.max(1, page - 1));
      
                window.scrollTo({
                  top: 0,
                  behavior: 'smooth',
                });
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>
      
            <span className="px-3 text-sm font-semibold">
              Page {creatorsPage}
            </span>
      
            <button
              type="button"
              disabled={!creatorsNext}
              onClick={() => {
                setCreatorsPage((page) => page + 1);
      
                window.scrollTo({
                  top: 0,
                  behavior: 'smooth',
                });
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>
      
          </div>
      
        </div>
      )}

    </section>

    {/* APPLICATIONS */}

    <section>

      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h2 className="text-xl font-bold">
            Creator Applications
          </h2>

          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {totalCount.toLocaleString()} application(s) found
          </p>
        </div>

        {/* STATUS FILTER */}

        <div className="flex items-center gap-2">

          <Filter className="h-4 w-4 shrink-0 text-gray-500" />

          <select
            value={filter}
            onChange={(event) =>
              handleFilterChange(
                event.target.value as StatusFilter
              )
            }
            className="rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-zinc-700 dark:bg-zinc-900"
          >
            <option value="all">All applications</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="withdrawn">Withdrawn</option>
          </select>

        </div>

      </div>

      {/* LOADING */}

      {loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-900">

          <RefreshCw className="mx-auto h-7 w-7 animate-spin text-indigo-500" />

          <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
            Loading creator applications...
          </p>

        </div>

      ) : applications.length === 0 ? (

        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center dark:border-zinc-700 dark:bg-zinc-900">

          <Users className="mx-auto h-10 w-10 text-gray-400" />

          <h3 className="mt-4 font-semibold">
            No applications found
          </h3>

          <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
            There are no applications matching this filter.
          </p>

        </div>

      ) : (

        <div className="space-y-4">

          {applications.map((application) => (

            <article
              key={application.id}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-indigo-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-indigo-900"
            >

              <div className="flex flex-col gap-5">

                {/* APPLICATION HEADER */}

                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">

                  <div className="min-w-0">

                    <div className="flex flex-wrap items-center gap-2">

                      <h3 className="text-lg font-bold">
                        @{application.username}
                      </h3>

                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${getStatusStyle(application.status)}`}>
                        {application.status}
                      </span>

                    </div>

                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                      Application #{application.id}
                    </p>

                  </div>

                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    Submitted {formatDate(application.created_at)}
                  </span>

                </div>

                {/* DETAILS */}

                <div className="grid gap-4 sm:grid-cols-3">

                  <InfoItem
                    label="Creator category"
                    value={categoryLabels[application.creator_category] || application.creator_category}
                  />

                  <InfoItem
                    label="Audience size"
                    value={application.audience_size.toLocaleString()}
                  />

                  <InfoItem
                    label="Social media"
                    value={application.social_media_handle || 'Not provided'}
                  />

                </div>

                {/* INTRODUCTION */}

                <div className="rounded-xl bg-gray-50 p-4 dark:bg-zinc-950">

                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">
                    Creator introduction
                  </p>

                  <p className="whitespace-pre-wrap text-sm leading-7 text-gray-700 dark:text-gray-300">
                    {application.introduction}
                  </p>

                </div>

                {/* REVIEW NOTE */}

                {application.review_note && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
                    <strong>Review note:</strong>{' '}
                    {application.review_note}
                  </div>
                )}

                {/* ACTIONS */}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-zinc-800">

                  <button
                    type="button"
                    onClick={() => setSelectedApplication(application)}
                    className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold transition hover:bg-gray-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
                  >
                    View details
                    <ExternalLink className="h-4 w-4" />
                  </button>

                  {application.status === 'pending' && (

                    <div className="flex flex-wrap gap-2">

                      <button
                        type="button"
                        onClick={() => handleApprove(application)}
                        disabled={processingId === application.id}
                        className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-green-700 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-4 w-4" />

                        {processingId === application.id
                          ? 'Processing...'
                          : 'Approve'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setRejectingApplication(application)}
                        disabled={processingId === application.id}
                        className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
                      >
                        <XCircle className="h-4 w-4" />
                        Reject
                      </button>

                    </div>

                  )}

                </div>

              </div>

            </article>

          ))}

        </div>

      )}

      {/* PAGINATION */}

      {!loading && totalCount > PAGE_SIZE && (

        <div className="mt-6 flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900 sm:flex-row sm:items-center sm:justify-between">

          <p className="text-sm text-gray-500 dark:text-gray-400">
            Showing{' '}
            {(currentPage - 1) * PAGE_SIZE + 1}
            {' '}to{' '}
            {Math.min(
              currentPage * PAGE_SIZE,
              totalCount
            )}
            {' '}of {totalCount} applications
          </p>

          <div className="flex items-center gap-2">

            <button
              type="button"
              disabled={!canGoPrevious}
              onClick={() => changePage(currentPage - 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              <ChevronLeft className="h-4 w-4" />
              Previous
            </button>

            <span className="px-3 text-sm font-semibold">
              {currentPage}
              {!serverPaginated && ` / ${totalPages}`}
            </span>

            <button
              type="button"
              disabled={!canGoNext}
              onClick={() => changePage(currentPage + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-800"
            >
              Next
              <ChevronRight className="h-4 w-4" />
            </button>

          </div>

        </div>

      )}

    </section>

  </div>

  {/* APPLICATION DETAILS MODAL */}

  {selectedApplication && (

    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/60 p-4">

      <div className="my-auto w-full max-w-2xl rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">

        <div className="mb-6 flex items-center justify-between gap-3">

          <div>
            <h2 className="text-xl font-bold">
              Application Details
            </h2>

            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              @{selectedApplication.username}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSelectedApplication(null)}
            className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-zinc-800"
            aria-label="Close details"
          >
            <X className="h-5 w-5" />
          </button>

        </div>

        <div className="max-h-[65vh] space-y-5 overflow-y-auto pr-1">

          <InfoItem
            label="Application ID"
            value={String(selectedApplication.id)}
          />

          <InfoItem
            label="Creator category"
            value={categoryLabels[selectedApplication.creator_category] || selectedApplication.creator_category}
          />

          <InfoItem
            label="Social media handle"
            value={selectedApplication.social_media_handle || 'Not provided'}
          />

          <InfoItem
            label="Audience size"
            value={selectedApplication.audience_size.toLocaleString()}
          />

          <InfoItem
            label="Application date"
            value={formatDate(selectedApplication.created_at)}
          />

          <InfoItem
            label="Status"
            value={selectedApplication.status}
          />

          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">
              Introduction
            </p>

            <p className="whitespace-pre-wrap rounded-xl bg-gray-50 p-4 text-sm leading-7 dark:bg-zinc-950">
              {selectedApplication.introduction}
            </p>
          </div>

          {selectedApplication.review_note && (
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-500">
                Review note
              </p>

              <p className="rounded-xl bg-gray-50 p-4 text-sm dark:bg-zinc-950">
                {selectedApplication.review_note}
              </p>
            </div>
          )}

        </div>

        {selectedApplication.status === 'pending' && (

          <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-gray-200 pt-5 dark:border-zinc-800">

            <button
              type="button"
              onClick={() => {
                setRejectingApplication(selectedApplication);
                setSelectedApplication(null);
              }}
              className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Reject
            </button>

            <button
              type="button"
              onClick={() => handleApprove(selectedApplication)}
              disabled={processingId === selectedApplication.id}
              className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
            >
              {processingId === selectedApplication.id
                ? 'Processing...'
                : 'Approve Creator'}
            </button>

          </div>

        )}

      </div>

    </div>

  )}

  {/* REJECTION MODAL */}

  {rejectingApplication && (

    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4">

      <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">

        <div className="flex items-center justify-between">

          <h2 className="text-xl font-bold">
            Reject Application
          </h2>

          <button
            type="button"
            onClick={() => {
              setRejectingApplication(null);
              setRejectionReason('');
            }}
            className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-zinc-800"
            aria-label="Close rejection form"
          >
            <X className="h-5 w-5" />
          </button>

        </div>

        <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
          You are rejecting the Founding Creator application
          from{' '}
          <strong className="text-gray-900 dark:text-white">
            @{rejectingApplication.username}
          </strong>.
        </p>

        <label className="mt-6 block">

          <span className="mb-2 block text-sm font-semibold">
            Rejection reason (optional)
          </span>

          <textarea
            rows={4}
            maxLength={1000}
            value={rejectionReason}
            onChange={(event) =>
              setRejectionReason(event.target.value)
            }
            placeholder="Provide a reason for the rejection..."
            className="w-full rounded-xl border border-gray-300 bg-white p-3 text-sm outline-none focus:border-red-500 dark:border-zinc-700 dark:bg-zinc-950"
          />

          <span className="mt-1 block text-right text-xs text-gray-500">
            {rejectionReason.length}/1000
          </span>

        </label>

        <div className="mt-6 flex justify-end gap-3">

          <button
            type="button"
            onClick={() => {
              setRejectingApplication(null);
              setRejectionReason('');
            }}
            className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold hover:bg-gray-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleReject}
            disabled={processingId !== null}
            className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {processingId !== null
              ? 'Rejecting...'
              : 'Confirm Rejection'}
          </button>

        </div>

      </div>

    </div>

  )}

</main>

);
}

// --------------------------------------------------
// REUSABLE COMPONENTS
// --------------------------------------------------

function StatCard({
icon: Icon,
label,
value,
description,
}: {
icon: React.ElementType;
label: string;
value: number;
description: string;
}) {
return (
<div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">

  <div className="flex items-center justify-between">

    <div>
      <p className="text-sm text-gray-500 dark:text-gray-400">
        {label}
      </p>

      <p className="mt-2 text-3xl font-bold">
        {value.toLocaleString()}
      </p>

      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
        {description}
      </p>
    </div>

    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
      <Icon className="h-6 w-6" />
    </div>

  </div>

</div>

);
}

function InfoItem({
label,
value,
}: {
label: string;
value: string;
}) {
return (
<div>
<p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
{label}
</p>

  <p className="mt-1 break-words text-sm font-medium text-gray-900 dark:text-white">
    {value}
  </p>
</div>

);
}