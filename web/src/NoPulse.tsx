/** What to do when the server or its database doesn't answer. */
export default function NoPulse(props: { retry: () => void }) {
  return (
    <div class="empty">
      <p>Your todos didn't load. Check that the server and its database are running.</p>
      <button type="button" class="paint" onClick={() => props.retry()}>
        Try again
      </button>
    </div>
  );
}
