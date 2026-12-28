using System.Text.Json;
using System.Text.Json.Serialization;
using Kusto.Language;
using Kusto.Language.Symbols;
using Kusto.Language.Syntax;

static class Intent
{
    record Query(string Id, string Kql);
    record Contract(string Id, string[] Output, string[] Sources, string[][] Filters, string[] Joins, string[] Aggregates);
    record Mutation(string Id, string Before, string After);
    record Batch(string[] Active, Query[] Queries, Contract[] Contracts, Mutation[] Mutations, string[] Evidence);

    public static int Check(string json, GlobalState globals)
    {
        var batch = JsonSerializer.Deserialize<Batch>(json, new JsonSerializerOptions
        {
            PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
            UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow
        });
        if (batch?.Active is not { Length: > 0 } || batch.Active.Any(string.IsNullOrWhiteSpace))
            throw new ArgumentException("Expected a nonempty inventory of active IDs.");
        var ids = batch.Active.ToHashSet();
        if (ids.Count != batch.Active.Length)
            throw new ArgumentException("Duplicate active ID.");

        Dictionary<string, T> Index<T>(T[] items, Func<T, string> key, string label)
        {
            var index = new Dictionary<string, T>();
            foreach (var item in items ?? [])
                if (item is null || !ids.Contains(key(item)) || !index.TryAdd(key(item), item))
                    throw new ArgumentException($"Unknown, duplicate or invalid ID in {label}.");
            if (index.Count != ids.Count)
                throw new ArgumentException($"Missing active ID in {label}.");
            return index;
        }

        var queries = Index(batch.Queries, q => q.Id, "queries");
        var contracts = Index(batch.Contracts, c => c.Id, "contracts");
        var mutations = Index(batch.Mutations, m => m.Id, "mutations");
        Index(batch.Evidence, id => id, "evidence");

        var failures = new List<object>();
        for (var i = 0; i < batch.Active.Length; i++)
        {
            var id = batch.Active[i];
            var query = queries[id].Kql;
            var contract = contracts[id];
            var mutation = mutations[id];
            if (string.IsNullOrWhiteSpace(query) || contract.Output is not { Length: > 0 } ||
                contract.Sources is null || contract.Filters is null || contract.Filters.Any(f => f is null) ||
                contract.Joins is null || contract.Aggregates is null)
                throw new ArgumentException($"Incomplete query or contract at index {i}.");
            if (string.IsNullOrEmpty(mutation.Before) || mutation.After is null || mutation.Before == mutation.After)
                throw new ArgumentException($"Invalid mutation at index {i}.");
            var start = query.IndexOf(mutation.Before, StringComparison.Ordinal);
            if (start < 0 || start != query.LastIndexOf(mutation.Before, StringComparison.Ordinal))
                throw new ArgumentException($"Mutation needs exactly one anchor at index {i}.");
            var changed = query.Remove(start, mutation.Before.Length).Insert(start, mutation.After);
            foreach (var (variant, text) in new[] { ("baseline", query), ("mutation", changed) })
            {
                var code = KustoCode.ParseAndAnalyze(text, globals);
                if (!code.HasSemantics)
                    throw new InvalidOperationException($"No semantic analysis at index {i}.");
                var errors = code.GetDiagnostics().Where(d => d.Severity == DiagnosticSeverity.Error)
                    .Select(d => d.Code).ToArray();
                if (errors.Length > 0)
                    failures.Add(new { index = i, variant, errors });
                else if (code.ResultType is not TableSymbol { IsOpen: false } result ||
                    !result.Columns.Select(c => $"{c.Name}:{c.Type.Name}").SequenceEqual(contract.Output))
                    failures.Add(new { index = i, variant, rule = "output" });
                else if (variant == "baseline")
                    foreach (var rule in Violations(code, contract))
                        failures.Add(new { index = i, variant, rule });
            }
        }
        Console.WriteLine(JsonSerializer.Serialize(new { mode = "static", queries = ids.Count, mutations = mutations.Count, failures }));
        return failures.Count == 0 ? 0 : 1;
    }

    static IEnumerable<string> Violations(KustoCode code, Contract contract)
    {
        var syntax = code.Syntax;
        var sources = syntax.GetDescendants<NameReference>()
            .Where(n => n.ReferencedSymbol is TableSymbol table && code.Globals.IsDatabaseTable(table))
            .Select(n => n.ReferencedSymbol.Name);
        if (!sources.SequenceEqual(contract.Sources)) yield return "sources";

        var filters = syntax.GetDescendants<FilterOperator>();
        if (filters.Count != contract.Filters.Length || filters.Where((f, i) =>
            !f.Condition.GetDescendantsOrSelf<NameReference>()
                .Where(n => n.ReferencedSymbol is ColumnSymbol)
                .Select(n => n.ReferencedSymbol.Name).SequenceEqual(contract.Filters[i])).Any())
            yield return "filters";

        var joins = syntax.GetDescendants<JoinOperator>().Select(j =>
            j.Parameters.FirstOrDefault(p => p.Name.SimpleName == "kind")?.Expression.ToString().Trim() ?? "innerunique");
        if (!joins.SequenceEqual(contract.Joins)) yield return "joins";

        var aggregates = syntax.GetDescendants<FunctionCallExpression>()
            .Where(f => f.Name.ReferencedSymbol is FunctionSymbol fn && code.Globals.IsAggregateFunction(fn))
            .Select(f => f.Name.ReferencedSymbol.Name);
        if (!aggregates.SequenceEqual(contract.Aggregates)) yield return "aggregates";
    }
}
