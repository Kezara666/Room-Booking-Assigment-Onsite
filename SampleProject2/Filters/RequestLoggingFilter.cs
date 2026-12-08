using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using System.Diagnostics;

namespace SampleProject2.Filters;

public class RequestLoggingFilter : IAsyncActionFilter
{
    private readonly ILogger<RequestLoggingFilter> _logger;

    public RequestLoggingFilter(ILogger<RequestLoggingFilter> logger)
    {
        _logger = logger;
    }

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var stopwatch = Stopwatch.StartNew();
        var request = context.HttpContext.Request;
        var user = context.HttpContext.User;

        _logger.LogInformation(
            "HTTP {Method} {Path} started | User: {User} | TraceId: {TraceId}",
            request.Method,
            request.Path,
            user.Identity?.Name ?? "Anonymous",
            context.HttpContext.TraceIdentifier);

        try
        {
            var resultContext = await next();
            stopwatch.Stop();

            var statusCode = GetStatusCode(resultContext.Result);

            _logger.LogInformation(
                "HTTP {Method} {Path} completed | Status: {StatusCode} | Duration: {Duration}ms | TraceId: {TraceId}",
                request.Method,
                request.Path,
                statusCode,
                stopwatch.ElapsedMilliseconds,
                context.HttpContext.TraceIdentifier);
        }
        catch (Exception ex)
        {
            stopwatch.Stop();
            _logger.LogError(ex,
                "HTTP {Method} {Path} failed | Duration: {Duration}ms | TraceId: {TraceId}",
                request.Method,
                request.Path,
                stopwatch.ElapsedMilliseconds,
                context.HttpContext.TraceIdentifier);
            throw;
        }
    }

    private static int GetStatusCode(IActionResult? result)
    {
        return result switch
        {
            ObjectResult objectResult => objectResult.StatusCode ?? 200,
            StatusCodeResult statusCodeResult => statusCodeResult.StatusCode,
            _ => 200
        };
    }
}