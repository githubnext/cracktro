using System.Text.Json;
using Kusto.Language;
using Kusto.Language.Symbols;

var manifest = args.Length == 4 && args[0] == "--manifest" && args[2] == "--schema";
if (!manifest && args.Length != 1 && !(args.Length == 3 && args[1] == "--schema"))
{
    Console.Error.WriteLine("Usage: KqlCheck <query.kql> [--schema <schema.json>] | --manifest <batch.json> --schema <schema.json>");
    return 2;
}

try
{
    if (manifest)
        return Intent.Check(File.ReadAllText(args[1]), ReadSchema(args[3]));

    var query = File.ReadAllText(args[0]);
    if (string.IsNullOrWhiteSpace(query))
        throw new ArgumentException("Query must not be empty.");

    KustoCode code;
    if (args.Length == 3)
    {
        var globals = ReadSchema(args[2]);
        code = KustoCode.ParseAndAnalyze(query, globals);
        if (!code.HasSemantics)
            throw new InvalidOperationException("Semantic analysis was not performed.");
    }
    else
    {
        code = KustoCode.Parse(query);
    }

    var diagnostics = code.GetDiagnostics().Select(d => new
    {
        code = d.Code,
        severity = d.Severity,
        start = d.Start,
        length = d.Length
    }).ToArray();
    Console.WriteLine(JsonSerializer.Serialize(new
    {
        mode = args.Length == 3 ? "syntax-and-semantics" : "syntax",
        diagnostics
    }));
    return diagnostics.Any(d => d.severity == DiagnosticSeverity.Error) ? 1 : 0;
}
catch (JsonException error)
{
    Console.Error.WriteLine($"Invalid JSON input at line {error.LineNumber}, byte {error.BytePositionInLine}.");
    return 2;
}
catch (Exception error) when (error is IOException or UnauthorizedAccessException)
{
    Console.Error.WriteLine("Cannot read KQL input. Check file paths and permissions.");
    return 2;
}
catch (Exception error) when (error is ArgumentException or InvalidOperationException)
{
    Console.Error.WriteLine($"KQL check failed: {error.Message}");
    return 2;
}

static GlobalState ReadSchema(string path)
{
    using var document = JsonDocument.Parse(File.ReadAllText(path));
    var root = document.RootElement;
    if (root.ValueKind != JsonValueKind.Object)
        throw new ArgumentException("Schema must be an object.");
    var properties = new HashSet<string>(StringComparer.Ordinal);
    foreach (var property in root.EnumerateObject())
        if ((property.Name != "database" && property.Name != "tables") || !properties.Add(property.Name))
            throw new ArgumentException("Schema supports only one database and one tables property.");
    if (!root.TryGetProperty("database", out var database) || database.ValueKind != JsonValueKind.String ||
        string.IsNullOrWhiteSpace(database.GetString()) ||
        !root.TryGetProperty("tables", out var tables) || tables.ValueKind != JsonValueKind.Object)
        throw new ArgumentException("Schema must contain a database name and a tables object.");

    var tableSymbols = new List<TableSymbol>();
    var tableNames = new HashSet<string>(StringComparer.Ordinal);
    foreach (var table in tables.EnumerateObject())
    {
        if (string.IsNullOrWhiteSpace(table.Name) || !tableNames.Add(table.Name) || table.Value.ValueKind != JsonValueKind.Object)
            throw new ArgumentException("Schema table names must be nonempty and unique, with column objects.");
        var columns = new List<ColumnSymbol>();
        var columnNames = new HashSet<string>(StringComparer.Ordinal);
        foreach (var column in table.Value.EnumerateObject())
        {
            if (string.IsNullOrWhiteSpace(column.Name) || !columnNames.Add(column.Name) || column.Value.ValueKind != JsonValueKind.String)
                throw new ArgumentException("Schema column names must be nonempty and unique, with string types.");
            var type = column.Value.GetString() switch
            {
                "bool" => ScalarTypes.Bool,
                "int" => ScalarTypes.Int,
                "long" => ScalarTypes.Long,
                "real" => ScalarTypes.Real,
                "decimal" => ScalarTypes.Decimal,
                "datetime" => ScalarTypes.DateTime,
                "timespan" => ScalarTypes.TimeSpan,
                "guid" => ScalarTypes.Guid,
                "string" => ScalarTypes.String,
                "dynamic" => ScalarTypes.Dynamic,
                _ => throw new ArgumentException("Schema contains an unsupported column type.")
            };
            columns.Add(new ColumnSymbol(column.Name, type));
        }
        tableSymbols.Add(new TableSymbol(table.Name, columns));
    }
    return GlobalState.Default.WithDatabase(new DatabaseSymbol(database.GetString(), tableSymbols.ToArray()));
}
