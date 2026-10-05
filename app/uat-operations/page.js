import UATOpsConsole from '../components/UATOpsConsole';

export const dynamic = 'force-dynamic';

/**
 * UAT Operations — the same everyday tasks, but pointed at the UAT backend
 * at http://3.7.233.228:8081/operations/*.
 *
 * Test locally first, then deploy to UAT.
 */
export default function UATOperationsPage() {
  return (
    <>
      <div className="page-head">
        <h1 className="page-title">UAT Operations</h1>
        <span className="page-sub">
          search → act → preview → confirm · calls the UAT backend at 3.7.233.228:8081
        </span>
      </div>
      <UATOpsConsole />
    </>
  );
}
