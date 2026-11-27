/** Accessible table alternative for chart image data (WCAG 1.1.1 / 1.3.1). */

export function ChartTable({ series = [], caption = 'Chart data' }) {
  return (
    <table className="jz-chart-table">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Series</th>
          <th scope="col">Latest</th>
          <th scope="col">Min</th>
          <th scope="col">Max</th>
          <th scope="col">Normal</th>
        </tr>
      </thead>
      <tbody>
        {series.map((row) => (
          <tr key={row.name}>
            <th scope="row">{row.name}</th>
            <td className="jz-num">{row.latest ?? '—'}</td>
            <td className="jz-num">{row.min ?? '—'}</td>
            <td className="jz-num">{row.max ?? '—'}</td>
            <td className="jz-num">{row.normal ?? '—'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
