"""URL routing for the Araknet late-order delay prediction API."""
from django.http import JsonResponse
from django.urls import path

from delay_predictor.views import HealthView, PredictLateRiskView


def _not_found(_request, exception=None):
    return JsonResponse(
        {"error": "Endpoint not found.", "code": "not_found"},
        status=404,
    )


def _server_error(_request):
    return JsonResponse(
        {"error": "An internal error occurred.", "code": "internal_error"},
        status=500,
    )


urlpatterns = [
    path("api/v1/health/", HealthView.as_view(), name="api-v1-health"),
    path(
        "api/v1/predict-late-risk/",
        PredictLateRiskView.as_view(),
        name="api-v1-predict-late-risk",
    ),
]

handler404 = _not_found
handler500 = _server_error
