import UATOpsConsole from '../components/UATOpsConsole';

export const dynamic = 'force-dynamic';

/**
 * UAT Operations — the same everyday tasks, but pointed at the KCC UAT backend
 * at https://kccnewuat.unionbankofindia.bank.in/v1/operations/*.
 *
 * Test locally first, then deploy to UAT.
 */
export default function UATOperationsPage() {
  return (
    <>
      <div className="page-head">
        <h1 className="page-title">UAT Operations</h1>
        <span className="page-sub">
          search → act → preview → confirm · calls the remote UAT backend
        </span>
      </div>
      <UATOpsConsole />
    </>
  );
}
